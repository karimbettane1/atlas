import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import {
  OFFICIAL_TEAMS,
  MATCHDAY_1_RESULTS,
  MATCHDAY_2_PAIRINGS,
  buildComplete15MatchdaySchedule,
} from '../db/seed.ts';
import { createTeamCrestDataUri } from '../db/teamCrests.ts';
import { generateRoundRobinFixtures } from '../services/FixtureGeneratorService.ts';
import { requireAuth, requireAdmin, type AuthRequest } from '../../src/middleware/auth.ts';

describe('ATLAS LEAGUE Automated Suite', () => {
  it('verifies 16-team single round-robin generator produces 120 unique matches and 15 matches per team', () => {
    const teamIds = Array.from({ length: 16 }, (_, i) => i + 1);
    const fixtures = generateRoundRobinFixtures(teamIds, {
      format: 'single_round_robin',
      startDate: '2026-12-12',
    });

    assert.equal(fixtures.length, 120);

    const pairSet = new Set<string>();
    const teamCounts = new Map<number, number>();
    const mdCounts = new Map<number, number>();

    for (const f of fixtures) {
      assert.notEqual(f.homeTeamId, f.awayTeamId);
      const key = `${Math.min(f.homeTeamId, f.awayTeamId)}-${Math.max(f.homeTeamId, f.awayTeamId)}`;
      assert.equal(pairSet.has(key), false, `Duplicate matchup detected: ${key}`);
      pairSet.add(key);

      teamCounts.set(f.homeTeamId, (teamCounts.get(f.homeTeamId) ?? 0) + 1);
      teamCounts.set(f.awayTeamId, (teamCounts.get(f.awayTeamId) ?? 0) + 1);
      mdCounts.set(f.matchdayNumber, (mdCounts.get(f.matchdayNumber) ?? 0) + 1);
    }

    assert.equal(pairSet.size, 120);
    assert.equal(teamCounts.size, 16);
    for (const count of teamCounts.values()) {
      assert.equal(count, 15);
    }
    assert.equal(mdCounts.size, 15);
    for (const count of mdCounts.values()) {
      assert.equal(count, 8);
    }
  });

  it('verifies double round-robin generator produces 240 directed matches across 30 matchdays', () => {
    const teamIds = Array.from({ length: 16 }, (_, i) => i + 1);
    const fixtures = generateRoundRobinFixtures(teamIds, {
      format: 'double_round_robin',
      startDate: '2026-12-12',
    });

    assert.equal(fixtures.length, 240);
    const orderedPairs = new Set(fixtures.map((f) => `${f.homeTeamId}-${f.awayTeamId}`));
    assert.equal(orderedPairs.size, 240);

    const mdSet = new Set(fixtures.map((f) => f.matchdayNumber));
    assert.equal(mdSet.size, 30);
  });

  it('rejects odd or insufficient team counts in round-robin generator', () => {
    assert.throws(() =>
      generateRoundRobinFixtures([1, 2, 3], { format: 'single_round_robin', startDate: '2026-12-12' })
    );
    assert.throws(() =>
      generateRoundRobinFixtures([1], { format: 'single_round_robin', startDate: '2026-12-12' })
    );
  });

  it('verifies seeded 15-matchday tournament schedule has 120 unique pairings and valid club crests', () => {
    assert.equal(OFFICIAL_TEAMS.length, 16);
    assert.equal(MATCHDAY_1_RESULTS.length, 8);
    assert.equal(MATCHDAY_2_PAIRINGS.length, 8);

    const rounds = buildComplete15MatchdaySchedule();
    assert.equal(rounds.length, 15);

    const teamNames = new Set(OFFICIAL_TEAMS.map((t) => t.name));
    const uniquePairs = new Set<string>();
    const appearances = new Map<string, number>();

    rounds.forEach((pairs, mdIdx) => {
      assert.equal(pairs.length, 8, `Matchday ${mdIdx + 1} must have 8 matches`);
      const mdTeams = new Set<string>();

      for (const [home, away] of pairs) {
        assert.ok(teamNames.has(home), `Unknown home team: ${home}`);
        assert.ok(teamNames.has(away), `Unknown away team: ${away}`);
        assert.notEqual(home, away);
        assert.equal(mdTeams.has(home), false, `${home} plays twice on matchday ${mdIdx + 1}`);
        assert.equal(mdTeams.has(away), false, `${away} plays twice on matchday ${mdIdx + 1}`);
        mdTeams.add(home);
        mdTeams.add(away);

        const pairKey = [home, away].sort().join(' vs ');
        assert.equal(uniquePairs.has(pairKey), false, `Duplicate pairing across season: ${pairKey}`);
        uniquePairs.add(pairKey);

        appearances.set(home, (appearances.get(home) ?? 0) + 1);
        appearances.set(away, (appearances.get(away) ?? 0) + 1);
      }
    });

    assert.equal(uniquePairs.size, 120);
    for (const t of OFFICIAL_TEAMS) {
      assert.equal(appearances.get(t.name), 15);
      const logo = createTeamCrestDataUri(t.short_name, t.name);
      assert.ok(logo.startsWith('/team-logos/'), `Expected local SVG logo for ${t.name}, got ${logo}`);
    }
  });

  it('rejects unauthenticated requests in requireAuth and requireAdmin middleware', async () => {
    const app = express();
    app.get('/protected', requireAuth, (_req, res) => res.json({ ok: true }));
    app.get('/admin-only', requireAdmin, (_req, res) => res.json({ ok: true }));
    app.get(
      '/non-admin',
      (req, _res, next) => {
        (req as AuthRequest).adminUser = { id: 2, uid: 'u2', email: 'viewer@atlas.com', name: 'Viewer', role: 'viewer' };
        next();
      },
      (req, res, next) => {
        const authReq = req as AuthRequest;
        if (!authReq.adminUser || authReq.adminUser.role !== 'admin') {
          res.status(403).json({ error: 'Forbidden' });
          return;
        }
        next();
      },
      (_req, res) => res.json({ ok: true })
    );

    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address() as { port: number };
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    try {
      const r1 = await fetch(`${baseUrl}/protected`);
      assert.equal(r1.status, 401);

      const r2 = await fetch(`${baseUrl}/admin-only`);
      assert.equal(r2.status, 401);

      const r3 = await fetch(`${baseUrl}/non-admin`);
      assert.equal(r3.status, 403);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
