import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { and, asc, desc, eq, ne, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { AppDatabase } from '../../src/db/index.ts';
import {
  announcements,
  auditLogs,
  matchdays,
  matches,
  pointAdjustments,
  teams,
  tournaments,
  users,
} from '../../src/db/schema.ts';
import { requireAdmin, type AuthRequest } from '../../src/middleware/auth.ts';
import { seedInitialTournament } from '../db/seed.ts';
import { createTeamCrestDataUri } from '../db/teamCrests.ts';
import { calculateStandings } from '../services/StandingsService.ts';
import { calculateTournamentStatistics } from '../services/StatisticsService.ts';
import { previewTournamentFixtures, saveGeneratedFixtures } from '../services/FixtureGeneratorService.ts';
import { recordAuditLog } from '../services/AuditService.ts';

function parseIntParam(value: string | string[] | undefined): number | null {
  if (!value || Array.isArray(value)) return null;
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function isNonNegativeInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 99;
}

function sanitizeImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/team-logos/') ||
    trimmed.startsWith('/icon.svg') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('data:image/svg+xml;') ||
    trimmed.startsWith('data:image/png;base64,') ||
    trimmed.startsWith('data:image/jpeg;base64,') ||
    trimmed.startsWith('data:image/webp;base64,')
  ) {
    return trimmed;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

function safeJsonParse(raw: string | null | undefined): Record<string, string> {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, string>;
  } catch {
    return {};
  }
}

function toTournamentDto(t: typeof tournaments.$inferSelect) {
  return {
    id: t.id,
    name: t.name,
    logo: t.logo ?? '/icon.svg',
    season: t.season,
    format: t.format,
    max_teams: t.maxTeams,
    start_date: t.startDate,
    end_date: t.endDate,
    points_win: t.pointsWin,
    points_draw: t.pointsDraw,
    points_loss: t.pointsLoss,
    tie_break_head_to_head: t.tieBreakHeadToHead,
    rules: safeJsonParse(t.rules),
    status: t.status,
    default_language: t.defaultLanguage,
    timezone: t.timezone,
    social_links: safeJsonParse(t.socialLinks),
    created_at: t.createdAt,
    updated_at: t.updatedAt,
  };
}

function toTeamDto(t: typeof teams.$inferSelect) {
  return {
    id: t.id,
    tournament_id: t.tournamentId,
    name: t.name,
    short_name: t.shortName,
    logo: t.logo ?? '',
    gamer_name: t.gamerName,
    gaming_username: t.gamingUsername,
    status: t.status,
    created_at: t.createdAt,
    updated_at: t.updatedAt,
  };
}

function toMatchdayDto(md: typeof matchdays.$inferSelect) {
  return {
    id: md.id,
    tournament_id: md.tournamentId,
    number: md.number,
    start_date: md.startDate,
    end_date: md.endDate,
    status: md.status,
    is_current: md.isCurrent,
    created_at: md.createdAt,
    updated_at: md.updatedAt,
  };
}

function toAnnouncementDto(a: typeof announcements.$inferSelect) {
  return {
    id: a.id,
    tournament_id: a.tournamentId,
    title: a.title,
    content: a.content,
    priority: a.priority,
    status: a.status,
    published_at: a.publishedAt,
    created_at: a.createdAt,
    updated_at: a.updatedAt,
  };
}

function asyncHandler(
  fn: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req as AuthRequest, res, next).catch((err) => {
      console.error('API route error:', err);
      if (!res.headersSent) {
        const message = err instanceof Error ? err.message : 'Internal server error.';
        res.status(500).json({ error: message });
      }
    });
  };
}

export function createApiRouter(db: AppDatabase) {
  const router = express.Router();

  // Lazily seed the tournament on the first incoming request (never during server startup)
  router.use(
    asyncHandler(async (_req, _res, next) => {
      await seedInitialTournament(db);
      next();
    })
  );

  // =========================================================================
  // AUTHENTICATION ENDPOINTS (Firebase Auth ID Token)
  // =========================================================================

  router.get('/user', requireAdmin, (req: AuthRequest, res) => {
    res.json({ user: req.adminUser });
  });

  // =========================================================================
  // PUBLIC TOURNAMENT ENDPOINTS
  // =========================================================================

  router.get(
    '/tournaments',
    asyncHandler(async (_req, res) => {
      const rows = await db.select().from(tournaments).orderBy(asc(tournaments.id));
      res.json(rows.map(toTournamentDto));
    })
  );

  router.get(
    '/tournaments/:id',
    asyncHandler(async (req, res) => {
      const id = parseIntParam(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid tournament ID.' });
        return;
      }

      const [tournament] = await db.select().from(tournaments).where(eq(tournaments.id, id)).limit(1);
      if (!tournament) {
        res.status(404).json({ error: 'Tournament not found.' });
        return;
      }

      const [currentMatchday] = await db
        .select()
        .from(matchdays)
        .where(and(eq(matchdays.tournamentId, id), eq(matchdays.isCurrent, 1)))
        .limit(1);

      const homeTeams = alias(teams, 'home_teams');
      const awayTeams = alias(teams, 'away_teams');

      const [nextMatch] = await db
        .select({
          id: matches.id,
          tournament_id: matches.tournamentId,
          matchday_id: matches.matchdayId,
          matchday_number: matchdays.number,
          home_team_id: matches.homeTeamId,
          away_team_id: matches.awayTeamId,
          home_team_name: homeTeams.name,
          home_short_name: homeTeams.shortName,
          home_logo: homeTeams.logo,
          away_team_name: awayTeams.name,
          away_short_name: awayTeams.shortName,
          away_logo: awayTeams.logo,
          home_score: matches.homeScore,
          away_score: matches.awayScore,
          match_datetime: matches.matchDatetime,
          status: matches.status,
          notes: matches.notes,
        })
        .from(matches)
        .innerJoin(matchdays, eq(matchdays.id, matches.matchdayId))
        .innerJoin(homeTeams, eq(homeTeams.id, matches.homeTeamId))
        .innerJoin(awayTeams, eq(awayTeams.id, matches.awayTeamId))
        .where(
          and(
            eq(matches.tournamentId, id),
            eq(matches.status, 'scheduled'),
            sql`${matches.matchDatetime} IS NOT NULL`
          )
        )
        .orderBy(asc(matches.matchDatetime))
        .limit(1);

      res.json({
        ...toTournamentDto(tournament),
        current_matchday: currentMatchday ? toMatchdayDto(currentMatchday) : null,
        next_match: nextMatch ? { ...nextMatch, home_logo: nextMatch.home_logo ?? '', away_logo: nextMatch.away_logo ?? '' } : null,
      });
    })
  );

  router.get(
    '/tournaments/:id/teams',
    asyncHandler(async (req, res) => {
      const id = parseIntParam(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid tournament ID.' });
        return;
      }
      const standings = await calculateStandings(db, id);
      res.json(standings);
    })
  );

  router.get(
    '/teams/:id',
    asyncHandler(async (req, res) => {
      const teamId = parseIntParam(req.params.id);
      if (!teamId) {
        res.status(400).json({ error: 'Invalid team ID.' });
        return;
      }

      const [team] = await db.select().from(teams).where(eq(teams.id, teamId)).limit(1);
      if (!team) {
        res.status(404).json({ error: 'Team not found.' });
        return;
      }

      const standings = await calculateStandings(db, team.tournamentId);
      const standing = standings.find((s) => s.team_id === teamId);

      const homeTeams = alias(teams, 'home_teams');
      const awayTeams = alias(teams, 'away_teams');

      const teamMatches = await db
        .select({
          id: matches.id,
          tournament_id: matches.tournamentId,
          matchday_id: matches.matchdayId,
          matchday_number: matchdays.number,
          home_team_id: matches.homeTeamId,
          away_team_id: matches.awayTeamId,
          home_team_name: homeTeams.name,
          home_short_name: homeTeams.shortName,
          home_logo: homeTeams.logo,
          away_team_name: awayTeams.name,
          away_short_name: awayTeams.shortName,
          away_logo: awayTeams.logo,
          home_score: matches.homeScore,
          away_score: matches.awayScore,
          match_datetime: matches.matchDatetime,
          status: matches.status,
          notes: matches.notes,
        })
        .from(matches)
        .innerJoin(matchdays, eq(matchdays.id, matches.matchdayId))
        .innerJoin(homeTeams, eq(homeTeams.id, matches.homeTeamId))
        .innerJoin(awayTeams, eq(awayTeams.id, matches.awayTeamId))
        .where(or(eq(matches.homeTeamId, teamId), eq(matches.awayTeamId, teamId)))
        .orderBy(asc(matchdays.number), asc(matches.matchDatetime));

      const formatted = teamMatches.map((m) => ({
        ...m,
        home_logo: m.home_logo ?? '',
        away_logo: m.away_logo ?? '',
      }));

      res.json({
        team: toTeamDto(team),
        standing,
        previous_results: formatted.filter((m) => m.status === 'completed').reverse(),
        upcoming_matches: formatted.filter((m) => m.status !== 'completed'),
      });
    })
  );

  router.get(
    '/tournaments/:id/matches',
    asyncHandler(async (req, res) => {
      const id = parseIntParam(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid tournament ID.' });
        return;
      }

      const conditions = [eq(matches.tournamentId, id)];

      const matchdayParam = typeof req.query.matchday === 'string' ? Number(req.query.matchday) : null;
      if (matchdayParam && Number.isInteger(matchdayParam)) {
        conditions.push(eq(matchdays.number, matchdayParam));
      }

      const teamParam = typeof req.query.team === 'string' ? Number(req.query.team) : null;
      if (teamParam && Number.isInteger(teamParam)) {
        conditions.push(or(eq(matches.homeTeamId, teamParam), eq(matches.awayTeamId, teamParam))!);
      }

      const statusParam = typeof req.query.status === 'string' ? req.query.status.trim() : '';
      if (statusParam && statusParam !== 'all') {
        conditions.push(eq(matches.status, statusParam));
      }

      const dateParam = typeof req.query.date === 'string' ? req.query.date.trim() : '';
      if (dateParam) {
        conditions.push(sql`substr(${matches.matchDatetime}, 1, 10) = ${dateParam}`);
      }

      const homeTeams = alias(teams, 'home_teams');
      const awayTeams = alias(teams, 'away_teams');

      const rows = await db
        .select({
          id: matches.id,
          tournament_id: matches.tournamentId,
          matchday_id: matches.matchdayId,
          matchday_number: matchdays.number,
          home_team_id: matches.homeTeamId,
          away_team_id: matches.awayTeamId,
          home_team_name: homeTeams.name,
          home_short_name: homeTeams.shortName,
          home_logo: homeTeams.logo,
          away_team_name: awayTeams.name,
          away_short_name: awayTeams.shortName,
          away_logo: awayTeams.logo,
          home_score: matches.homeScore,
          away_score: matches.awayScore,
          match_datetime: matches.matchDatetime,
          status: matches.status,
          notes: matches.notes,
        })
        .from(matches)
        .innerJoin(matchdays, eq(matchdays.id, matches.matchdayId))
        .innerJoin(homeTeams, eq(homeTeams.id, matches.homeTeamId))
        .innerJoin(awayTeams, eq(awayTeams.id, matches.awayTeamId))
        .where(and(...conditions))
        .orderBy(asc(matchdays.number), asc(matches.matchDatetime), asc(matches.id));

      res.json(
        rows.map((m) => ({
          ...m,
          home_logo: m.home_logo ?? '',
          away_logo: m.away_logo ?? '',
        }))
      );
    })
  );

  router.get(
    '/tournaments/:id/results',
    asyncHandler(async (req, res) => {
      const id = parseIntParam(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid tournament ID.' });
        return;
      }

      const conditions = [eq(matches.tournamentId, id), eq(matches.status, 'completed')];
      const matchdayParam = typeof req.query.matchday === 'string' ? Number(req.query.matchday) : null;
      if (matchdayParam && Number.isInteger(matchdayParam)) {
        conditions.push(eq(matchdays.number, matchdayParam));
      }

      const homeTeams = alias(teams, 'home_teams');
      const awayTeams = alias(teams, 'away_teams');

      const rows = await db
        .select({
          id: matches.id,
          tournament_id: matches.tournamentId,
          matchday_id: matches.matchdayId,
          matchday_number: matchdays.number,
          home_team_id: matches.homeTeamId,
          away_team_id: matches.awayTeamId,
          home_team_name: homeTeams.name,
          home_short_name: homeTeams.shortName,
          home_logo: homeTeams.logo,
          away_team_name: awayTeams.name,
          away_short_name: awayTeams.shortName,
          away_logo: awayTeams.logo,
          home_score: matches.homeScore,
          away_score: matches.awayScore,
          match_datetime: matches.matchDatetime,
          status: matches.status,
          notes: matches.notes,
        })
        .from(matches)
        .innerJoin(matchdays, eq(matchdays.id, matches.matchdayId))
        .innerJoin(homeTeams, eq(homeTeams.id, matches.homeTeamId))
        .innerJoin(awayTeams, eq(awayTeams.id, matches.awayTeamId))
        .where(and(...conditions))
        .orderBy(desc(matchdays.number), desc(matches.matchDatetime), asc(matches.id));

      res.json(
        rows.map((m) => ({
          ...m,
          home_logo: m.home_logo ?? '',
          away_logo: m.away_logo ?? '',
        }))
      );
    })
  );

  router.get(
    '/tournaments/:id/standings',
    asyncHandler(async (req, res) => {
      const id = parseIntParam(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid tournament ID.' });
        return;
      }

      const standings = await calculateStandings(db, id);
      const adjustments = await db
        .select({
          id: pointAdjustments.id,
          tournament_id: pointAdjustments.tournamentId,
          team_id: pointAdjustments.teamId,
          team_name: teams.name,
          team_short_name: teams.shortName,
          points: pointAdjustments.points,
          reason: pointAdjustments.reason,
          created_at: pointAdjustments.createdAt,
        })
        .from(pointAdjustments)
        .innerJoin(teams, eq(teams.id, pointAdjustments.teamId))
        .where(eq(pointAdjustments.tournamentId, id))
        .orderBy(desc(pointAdjustments.createdAt));

      res.json({ standings, adjustments });
    })
  );

  router.get(
    '/tournaments/:id/statistics',
    asyncHandler(async (req, res) => {
      const id = parseIntParam(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid tournament ID.' });
        return;
      }
      res.json(await calculateTournamentStatistics(db, id));
    })
  );

  router.get(
    '/tournaments/:id/matchdays',
    asyncHandler(async (req, res) => {
      const id = parseIntParam(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid tournament ID.' });
        return;
      }

      const rows = await db
        .select({
          id: matchdays.id,
          tournament_id: matchdays.tournamentId,
          number: matchdays.number,
          start_date: matchdays.startDate,
          end_date: matchdays.endDate,
          status: matchdays.status,
          is_current: matchdays.isCurrent,
          total_matches: sql<number>`COUNT(${matches.id})`,
          completed_matches: sql<number>`COALESCE(SUM(CASE WHEN ${matches.status} = 'completed' THEN 1 ELSE 0 END), 0)`,
        })
        .from(matchdays)
        .leftJoin(matches, eq(matches.matchdayId, matchdays.id))
        .where(eq(matchdays.tournamentId, id))
        .groupBy(matchdays.id)
        .orderBy(asc(matchdays.number));

      res.json(
        rows.map((r) => ({
          ...r,
          total_matches: Number(r.total_matches ?? 0),
          completed_matches: Number(r.completed_matches ?? 0),
        }))
      );
    })
  );

  router.get(
    '/tournaments/:id/announcements',
    asyncHandler(async (req, res) => {
      const id = parseIntParam(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid tournament ID.' });
        return;
      }
      const rows = await db
        .select()
        .from(announcements)
        .where(and(eq(announcements.tournamentId, id), eq(announcements.status, 'published')))
        .orderBy(desc(announcements.publishedAt), desc(announcements.id));
      res.json(rows.map(toAnnouncementDto));
    })
  );

  router.get(
    '/tournaments/:id/rules',
    asyncHandler(async (req, res) => {
      const id = parseIntParam(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid tournament ID.' });
        return;
      }
      const [row] = await db
        .select({
          id: tournaments.id,
          name: tournaments.name,
          format: tournaments.format,
          max_teams: tournaments.maxTeams,
          points_win: tournaments.pointsWin,
          points_draw: tournaments.pointsDraw,
          points_loss: tournaments.pointsLoss,
          tie_break_head_to_head: tournaments.tieBreakHeadToHead,
          rules: tournaments.rules,
        })
        .from(tournaments)
        .where(eq(tournaments.id, id))
        .limit(1);

      if (!row) {
        res.status(404).json({ error: 'Tournament not found.' });
        return;
      }
      res.json({
        ...row,
        rules: safeJsonParse(row.rules),
      });
    })
  );

  // =========================================================================
  // PROTECTED ADMIN ENDPOINTS
  // =========================================================================

  router.get(
    '/admin/dashboard',
    requireAdmin,
    asyncHandler(async (req, res) => {
      const tournamentId = Number(req.query.tournament_id || 1);
      const stats = await calculateTournamentStatistics(db, tournamentId);
      const standings = await calculateStandings(db, tournamentId);

      const [currentMatchday] = await db
        .select()
        .from(matchdays)
        .where(and(eq(matchdays.tournamentId, tournamentId), eq(matchdays.isCurrent, 1)))
        .limit(1);

      const homeTeams = alias(teams, 'home_teams');
      const awayTeams = alias(teams, 'away_teams');

      const recentResults = await db
        .select({
          id: matches.id,
          tournament_id: matches.tournamentId,
          matchday_id: matches.matchdayId,
          matchday_number: matchdays.number,
          home_team_id: matches.homeTeamId,
          away_team_id: matches.awayTeamId,
          home_team_name: homeTeams.name,
          home_short_name: homeTeams.shortName,
          home_logo: homeTeams.logo,
          away_team_name: awayTeams.name,
          away_short_name: awayTeams.shortName,
          away_logo: awayTeams.logo,
          home_score: matches.homeScore,
          away_score: matches.awayScore,
          match_datetime: matches.matchDatetime,
          status: matches.status,
          notes: matches.notes,
        })
        .from(matches)
        .innerJoin(matchdays, eq(matchdays.id, matches.matchdayId))
        .innerJoin(homeTeams, eq(homeTeams.id, matches.homeTeamId))
        .innerJoin(awayTeams, eq(awayTeams.id, matches.awayTeamId))
        .where(and(eq(matches.tournamentId, tournamentId), eq(matches.status, 'completed')))
        .orderBy(desc(matches.updatedAt), desc(matchdays.number))
        .limit(8);

      res.json({
        stats,
        leader: standings[0] ?? null,
        standings: standings.slice(0, 5),
        current_matchday: currentMatchday ? toMatchdayDto(currentMatchday) : null,
        recent_results: recentResults.map((m) => ({
          ...m,
          home_logo: m.home_logo ?? '',
          away_logo: m.away_logo ?? '',
        })),
      });
    })
  );

  router.post(
    '/admin/upload',
    requireAdmin,
    asyncHandler(async (req: AuthRequest, res) => {
      const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
      const match = dataUrl.match(/^data:(image\/(?:png|jpeg|webp|svg\+xml));base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        res.status(422).json({ error: 'Invalid image payload. Allowed formats: PNG, JPEG, WEBP, SVG.' });
        return;
      }

      const mime = match[1];
      const buf = Buffer.from(match[2], 'base64');
      if (buf.length > 2 * 1024 * 1024) {
        res.status(422).json({ error: 'Image size must not exceed 2 MB.' });
        return;
      }

      let finalBuf = buf;
      const ext = mime === 'image/png' ? 'png' : mime === 'image/jpeg' ? 'jpg' : mime === 'image/webp' ? 'webp' : 'svg';
      if (ext === 'svg') {
        const svgText = buf
          .toString('utf8')
          .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
          .replace(/\son\w+="[^"]*"/gi, '');
        finalBuf = Buffer.from(svgText, 'utf8');
      }

      const uploadDir = path.resolve(process.cwd(), 'data', 'uploads');
      fs.mkdirSync(uploadDir, { recursive: true });
      const filename = `crest_${crypto.randomUUID()}.${ext}`;
      const targetPath = path.resolve(uploadDir, filename);
      if (!targetPath.startsWith(uploadDir + path.sep)) {
        res.status(400).json({ error: 'Invalid upload path.' });
        return;
      }

      fs.writeFileSync(targetPath, finalBuf);
      const url = `/uploads/${filename}`;
      await recordAuditLog(db, { userId: req.adminUser!.id, action: 'upload_logo', entityType: 'media', newValues: { url } });
      res.status(201).json({ url });
    })
  );

  // Teams CRUD
  router.post(
    '/admin/teams',
    requireAdmin,
    asyncHandler(async (req: AuthRequest, res) => {
      const tournamentId = Number(req.body?.tournament_id || 1);
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const shortName =
        typeof req.body?.short_name === 'string' ? req.body.short_name.trim().toUpperCase().slice(0, 5) : '';
      const gamerName = typeof req.body?.gamer_name === 'string' ? req.body.gamer_name.trim() : '';
      const gamingUsername = typeof req.body?.gaming_username === 'string' ? req.body.gaming_username.trim() : null;
      const status = req.body?.status === 'inactive' ? 'inactive' : 'active';

      if (!name || !shortName || !gamerName) {
        res.status(422).json({ error: 'Team name, short name, and gamer name are required.' });
        return;
      }

      const [tournament] = await db
        .select({ maxTeams: tournaments.maxTeams })
        .from(tournaments)
        .where(eq(tournaments.id, tournamentId))
        .limit(1);
      if (!tournament) {
        res.status(404).json({ error: 'Tournament not found.' });
        return;
      }

      const [countRow] = await db
        .select({ cnt: sql<number>`COUNT(*)` })
        .from(teams)
        .where(eq(teams.tournamentId, tournamentId));
      if (Number(countRow?.cnt ?? 0) >= tournament.maxTeams) {
        res.status(422).json({ error: `Tournament is limited to ${tournament.maxTeams} teams.` });
        return;
      }

      const [duplicate] = await db
        .select({ id: teams.id })
        .from(teams)
        .where(and(eq(teams.tournamentId, tournamentId), sql`LOWER(${teams.name}) = LOWER(${name})`))
        .limit(1);
      if (duplicate) {
        res.status(422).json({ error: 'A team with this name already exists in the tournament.' });
        return;
      }

      const logo = sanitizeImageUrl(req.body?.logo) ?? createTeamCrestDataUri(shortName, name);

      const [created] = await db
        .insert(teams)
        .values({ tournamentId, name, shortName, logo, gamerName, gamingUsername, status })
        .returning();

      const dto = toTeamDto(created);
      await recordAuditLog(db, {
        userId: req.adminUser!.id,
        action: 'create_team',
        entityType: 'team',
        entityId: created.id,
        newValues: dto,
      });
      res.status(201).json(dto);
    })
  );

  router.put(
    '/admin/teams/:id',
    requireAdmin,
    asyncHandler(async (req: AuthRequest, res) => {
      const teamId = parseIntParam(req.params.id);
      if (!teamId) {
        res.status(400).json({ error: 'Invalid team ID.' });
        return;
      }

      const [existing] = await db.select().from(teams).where(eq(teams.id, teamId)).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Team not found.' });
        return;
      }

      const name = typeof req.body?.name === 'string' && req.body.name.trim() ? req.body.name.trim() : existing.name;
      const shortName =
        typeof req.body?.short_name === 'string' && req.body.short_name.trim()
          ? req.body.short_name.trim().toUpperCase().slice(0, 5)
          : existing.shortName;
      const gamerName =
        typeof req.body?.gamer_name === 'string' && req.body.gamer_name.trim()
          ? req.body.gamer_name.trim()
          : existing.gamerName;
      const gamingUsername =
        req.body?.gaming_username !== undefined
          ? typeof req.body.gaming_username === 'string'
            ? req.body.gaming_username.trim() || null
            : null
          : existing.gamingUsername;
      const status =
        req.body?.status === 'inactive'
          ? 'inactive'
          : req.body?.status === 'active'
          ? 'active'
          : existing.status;
      const logo =
        req.body?.logo !== undefined ? sanitizeImageUrl(req.body.logo) ?? existing.logo ?? '' : existing.logo ?? '';

      const [dup] = await db
        .select({ id: teams.id })
        .from(teams)
        .where(
          and(
            eq(teams.tournamentId, existing.tournamentId),
            sql`LOWER(${teams.name}) = LOWER(${name})`,
            ne(teams.id, teamId)
          )
        )
        .limit(1);

      if (dup) {
        res.status(422).json({ error: 'Another team already uses that name.' });
        return;
      }

      const [updated] = await db
        .update(teams)
        .set({
          name,
          shortName,
          logo,
          gamerName,
          gamingUsername,
          status,
          updatedAt: new Date(),
        })
        .where(eq(teams.id, teamId))
        .returning();

      const dto = toTeamDto(updated);
      await recordAuditLog(db, {
        userId: req.adminUser!.id,
        action: 'update_team',
        entityType: 'team',
        entityId: teamId,
        oldValues: toTeamDto(existing),
        newValues: dto,
      });
      res.json(dto);
    })
  );

  router.delete(
    '/admin/teams/:id',
    requireAdmin,
    asyncHandler(async (req: AuthRequest, res) => {
      const teamId = parseIntParam(req.params.id);
      if (!teamId) {
        res.status(400).json({ error: 'Invalid team ID.' });
        return;
      }
      const [existing] = await db.select().from(teams).where(eq(teams.id, teamId)).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Team not found.' });
        return;
      }

      const [matchCount] = await db
        .select({ cnt: sql<number>`COUNT(*)` })
        .from(matches)
        .where(or(eq(matches.homeTeamId, teamId), eq(matches.awayTeamId, teamId)));

      if (Number(matchCount?.cnt ?? 0) > 0) {
        res.status(409).json({
          error:
            'Cannot delete a team with existing match records. Deactivate the team or remove its unplayed matches first.',
        });
        return;
      }

      await db.delete(teams).where(eq(teams.id, teamId));
      await recordAuditLog(db, {
        userId: req.adminUser!.id,
        action: 'delete_team',
        entityType: 'team',
        entityId: teamId,
        oldValues: toTeamDto(existing),
      });
      res.json({ message: 'Team deleted successfully.' });
    })
  );

  // Matchdays CRUD
  router.post(
    '/admin/matchdays',
    requireAdmin,
    asyncHandler(async (req: AuthRequest, res) => {
      const tournamentId = Number(req.body?.tournament_id || 1);
      const number = Number(req.body?.number);
      const startDate = typeof req.body?.start_date === 'string' ? req.body.start_date : null;
      const endDate = typeof req.body?.end_date === 'string' ? req.body.end_date : null;
      const status = ['upcoming', 'in_progress', 'completed'].includes(req.body?.status) ? req.body.status : 'upcoming';
      const isCurrent = req.body?.is_current ? 1 : 0;

      if (!Number.isInteger(number) || number < 1) {
        res.status(422).json({ error: 'Matchday number must be a positive integer.' });
        return;
      }

      try {
        const created = await db.transaction(async (tx) => {
          if (isCurrent) {
            await tx.update(matchdays).set({ isCurrent: 0 }).where(eq(matchdays.tournamentId, tournamentId));
          }
          const [row] = await tx
            .insert(matchdays)
            .values({ tournamentId, number, startDate, endDate, status, isCurrent })
            .returning();
          return row;
        });

        const dto = toMatchdayDto(created);
        await recordAuditLog(db, {
          userId: req.adminUser!.id,
          action: 'create_matchday',
          entityType: 'matchday',
          entityId: created.id,
          newValues: dto,
        });
        res.status(201).json(dto);
      } catch (err) {
        res.status(422).json({ error: err instanceof Error ? err.message : 'Unable to create matchday.' });
      }
    })
  );

  router.put(
    '/admin/matchdays/:id',
    requireAdmin,
    asyncHandler(async (req: AuthRequest, res) => {
      const id = parseIntParam(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid matchday ID.' });
        return;
      }

      const [existing] = await db.select().from(matchdays).where(eq(matchdays.id, id)).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Matchday not found.' });
        return;
      }

      const startDate = req.body?.start_date !== undefined ? req.body.start_date : existing.startDate;
      const endDate = req.body?.end_date !== undefined ? req.body.end_date : existing.endDate;
      const status = ['upcoming', 'in_progress', 'completed'].includes(req.body?.status)
        ? req.body.status
        : existing.status;
      const isCurrent = req.body?.is_current !== undefined ? (req.body.is_current ? 1 : 0) : existing.isCurrent;

      const updated = await db.transaction(async (tx) => {
        if (isCurrent) {
          await tx.update(matchdays).set({ isCurrent: 0 }).where(eq(matchdays.tournamentId, existing.tournamentId));
        }
        const [row] = await tx
          .update(matchdays)
          .set({ startDate, endDate, status, isCurrent, updatedAt: new Date() })
          .where(eq(matchdays.id, id))
          .returning();
        return row;
      });

      const dto = toMatchdayDto(updated);
      await recordAuditLog(db, {
        userId: req.adminUser!.id,
        action: 'update_matchday',
        entityType: 'matchday',
        entityId: id,
        oldValues: toMatchdayDto(existing),
        newValues: dto,
      });
      res.json(dto);
    })
  );

  // Matches CRUD & Results
  router.post(
    '/admin/matches',
    requireAdmin,
    asyncHandler(async (req: AuthRequest, res) => {
      const tournamentId = Number(req.body?.tournament_id || 1);
      const matchdayId = Number(req.body?.matchday_id);
      const homeTeamId = Number(req.body?.home_team_id);
      const awayTeamId = Number(req.body?.away_team_id);
      const matchDatetime = typeof req.body?.match_datetime === 'string' ? req.body.match_datetime : null;
      const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim() || null : null;

      if (!Number.isInteger(matchdayId) || !Number.isInteger(homeTeamId) || !Number.isInteger(awayTeamId)) {
        res.status(422).json({ error: 'Matchday, home team, and away team are required.' });
        return;
      }
      if (homeTeamId === awayTeamId) {
        res.status(422).json({ error: 'Home team and away team must be different.' });
        return;
      }

      const [created] = await db
        .insert(matches)
        .values({
          tournamentId,
          matchdayId,
          homeTeamId,
          awayTeamId,
          homeScore: null,
          awayScore: null,
          matchDatetime,
          status: 'scheduled',
          notes,
        })
        .returning();

      await recordAuditLog(db, {
        userId: req.adminUser!.id,
        action: 'create_match',
        entityType: 'match',
        entityId: created.id,
        newValues: created,
      });
      res.status(201).json({
        id: created.id,
        tournament_id: created.tournamentId,
        matchday_id: created.matchdayId,
        home_team_id: created.homeTeamId,
        away_team_id: created.awayTeamId,
        home_score: created.homeScore,
        away_score: created.awayScore,
        match_datetime: created.matchDatetime,
        status: created.status,
        notes: created.notes,
      });
    })
  );

  router.put(
    '/admin/matches/:id',
    requireAdmin,
    asyncHandler(async (req: AuthRequest, res) => {
      const id = parseIntParam(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid match ID.' });
        return;
      }

      const [existing] = await db.select().from(matches).where(eq(matches.id, id)).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Match not found.' });
        return;
      }

      const matchdayId = req.body?.matchday_id ? Number(req.body.matchday_id) : existing.matchdayId;
      const homeTeamId = req.body?.home_team_id ? Number(req.body.home_team_id) : existing.homeTeamId;
      const awayTeamId = req.body?.away_team_id ? Number(req.body.away_team_id) : existing.awayTeamId;
      if (homeTeamId === awayTeamId) {
        res.status(422).json({ error: 'Home team and away team must be different.' });
        return;
      }

      const allowedStatuses = ['scheduled', 'in_progress', 'completed', 'postponed', 'cancelled'];
      const status = allowedStatuses.includes(req.body?.status) ? String(req.body.status) : existing.status;
      const matchDatetime =
        req.body?.match_datetime !== undefined
          ? typeof req.body.match_datetime === 'string'
            ? req.body.match_datetime
            : null
          : existing.matchDatetime;
      const notes =
        req.body?.notes !== undefined
          ? typeof req.body.notes === 'string'
            ? req.body.notes
            : null
          : existing.notes;

      const homeScore = status === 'completed' ? existing.homeScore : null;
      const awayScore = status === 'completed' ? existing.awayScore : null;

      const [updated] = await db
        .update(matches)
        .set({
          matchdayId,
          homeTeamId,
          awayTeamId,
          matchDatetime,
          status,
          homeScore,
          awayScore,
          notes,
          updatedAt: new Date(),
        })
        .where(eq(matches.id, id))
        .returning();

      await recordAuditLog(db, {
        userId: req.adminUser!.id,
        action: 'update_match',
        entityType: 'match',
        entityId: id,
        oldValues: existing,
        newValues: updated,
      });
      res.json({
        id: updated.id,
        tournament_id: updated.tournamentId,
        matchday_id: updated.matchdayId,
        home_team_id: updated.homeTeamId,
        away_team_id: updated.awayTeamId,
        home_score: updated.homeScore,
        away_score: updated.awayScore,
        match_datetime: updated.matchDatetime,
        status: updated.status,
        notes: updated.notes,
      });
    })
  );

  router.delete(
    '/admin/matches/:id',
    requireAdmin,
    asyncHandler(async (req: AuthRequest, res) => {
      const id = parseIntParam(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid match ID.' });
        return;
      }
      const [existing] = await db.select().from(matches).where(eq(matches.id, id)).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Match not found.' });
        return;
      }
      if (existing.status === 'completed') {
        res.status(409).json({ error: 'Reset the completed result before deleting this match.' });
        return;
      }
      await db.delete(matches).where(eq(matches.id, id));
      await recordAuditLog(db, {
        userId: req.adminUser!.id,
        action: 'delete_match',
        entityType: 'match',
        entityId: id,
        oldValues: existing,
      });
      res.json({ message: 'Match deleted successfully.' });
    })
  );

  router.patch(
    '/admin/matches/:id/result',
    requireAdmin,
    asyncHandler(async (req: AuthRequest, res) => {
      const id = parseIntParam(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid match ID.' });
        return;
      }

      const homeScore = req.body?.home_score;
      const awayScore = req.body?.away_score;
      const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim() || null : undefined;

      if (!isNonNegativeInt(homeScore) || !isNonNegativeInt(awayScore)) {
        res.status(422).json({ error: 'Scores must be non-negative integers (0–99).' });
        return;
      }

      const [existing] = await db.select().from(matches).where(eq(matches.id, id)).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Match not found.' });
        return;
      }

      const updated = await db.transaction(async (tx) => {
        const [matchRow] = await tx
          .update(matches)
          .set({
            homeScore,
            awayScore,
            status: 'completed',
            notes: notes !== undefined ? notes : existing.notes,
            updatedAt: new Date(),
          })
          .where(eq(matches.id, id))
          .returning();

        const [counts] = await tx
          .select({
            total: sql<number>`COUNT(*)`,
            done: sql<number>`COALESCE(SUM(CASE WHEN ${matches.status} = 'completed' THEN 1 ELSE 0 END), 0)`,
          })
          .from(matches)
          .where(eq(matches.matchdayId, existing.matchdayId));

        const total = Number(counts?.total ?? 0);
        const done = Number(counts?.done ?? 0);
        if (total > 0 && done === total) {
          await tx
            .update(matchdays)
            .set({ status: 'completed', updatedAt: new Date() })
            .where(eq(matchdays.id, existing.matchdayId));
        } else if (done > 0) {
          await tx
            .update(matchdays)
            .set({ status: 'in_progress', updatedAt: new Date() })
            .where(eq(matchdays.id, existing.matchdayId));
        }

        return matchRow;
      });

      const standings = await calculateStandings(db, existing.tournamentId);
      await recordAuditLog(db, {
        userId: req.adminUser!.id,
        action: 'save_result',
        entityType: 'match',
        entityId: id,
        oldValues: existing,
        newValues: updated,
      });

      res.json({
        match: {
          id: updated.id,
          tournament_id: updated.tournamentId,
          matchday_id: updated.matchdayId,
          home_team_id: updated.homeTeamId,
          away_team_id: updated.awayTeamId,
          home_score: updated.homeScore,
          away_score: updated.awayScore,
          match_datetime: updated.matchDatetime,
          status: updated.status,
          notes: updated.notes,
        },
        standings,
      });
    })
  );

  router.delete(
    '/admin/matches/:id/result',
    requireAdmin,
    asyncHandler(async (req: AuthRequest, res) => {
      const id = parseIntParam(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid match ID.' });
        return;
      }

      const [existing] = await db.select().from(matches).where(eq(matches.id, id)).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Match not found.' });
        return;
      }

      await db.transaction(async (tx) => {
        await tx
          .update(matches)
          .set({ homeScore: null, awayScore: null, status: 'scheduled', updatedAt: new Date() })
          .where(eq(matches.id, id));

        const [counts] = await tx
          .select({
            done: sql<number>`COALESCE(SUM(CASE WHEN ${matches.status} = 'completed' THEN 1 ELSE 0 END), 0)`,
          })
          .from(matches)
          .where(eq(matches.matchdayId, existing.matchdayId));

        const mdStatus = Number(counts?.done ?? 0) === 0 ? 'upcoming' : 'in_progress';
        await tx
          .update(matchdays)
          .set({ status: mdStatus, updatedAt: new Date() })
          .where(eq(matchdays.id, existing.matchdayId));
      });

      const standings = await calculateStandings(db, existing.tournamentId);
      await recordAuditLog(db, {
        userId: req.adminUser!.id,
        action: 'reset_result',
        entityType: 'match',
        entityId: id,
        oldValues: existing,
      });
      res.json({ message: 'Match result reset to scheduled.', standings });
    })
  );

  // Fixture generation
  router.post(
    '/admin/fixtures/preview',
    requireAdmin,
    asyncHandler(async (req, res) => {
      try {
        const tournamentId = Number(req.body?.tournament_id || 1);
        const format =
          req.body?.format === 'double_round_robin'
            ? 'double_round_robin'
            : req.body?.format === 'single_round_robin'
            ? 'single_round_robin'
            : undefined;
        const startDate = typeof req.body?.start_date === 'string' ? req.body.start_date : undefined;
        const daysBetweenMatchdays = req.body?.days_between_matchdays ? Number(req.body.days_between_matchdays) : 7;

        const preview = await previewTournamentFixtures(db, tournamentId, {
          format,
          startDate,
          daysBetweenMatchdays,
        });
        res.json(preview);
      } catch (err) {
        res.status(422).json({ error: err instanceof Error ? err.message : 'Unable to preview fixtures.' });
      }
    })
  );

  router.post(
    '/admin/fixtures/generate',
    requireAdmin,
    asyncHandler(async (req: AuthRequest, res) => {
      try {
        const tournamentId = Number(req.body?.tournament_id || 1);
        const format =
          req.body?.format === 'double_round_robin'
            ? 'double_round_robin'
            : req.body?.format === 'single_round_robin'
            ? 'single_round_robin'
            : undefined;
        const startDate = typeof req.body?.start_date === 'string' ? req.body.start_date : undefined;
        const daysBetweenMatchdays = req.body?.days_between_matchdays ? Number(req.body.days_between_matchdays) : 7;
        const customMatchDatetimes = req.body?.custom_match_datetimes;

        const result = await saveGeneratedFixtures(db, tournamentId, {
          format,
          startDate,
          daysBetweenMatchdays,
          customMatchDatetimes,
        });

        await recordAuditLog(db, {
          userId: req.adminUser!.id,
          action: 'generate_fixtures',
          entityType: 'tournament',
          entityId: tournamentId,
          newValues: result,
        });
        res.json(result);
      } catch (err) {
        res.status(409).json({ error: err instanceof Error ? err.message : 'Unable to generate fixtures.' });
      }
    })
  );

  // Standings recalculation & Point Adjustments
  router.post(
    '/admin/standings/recalculate',
    requireAdmin,
    asyncHandler(async (req: AuthRequest, res) => {
      const tournamentId = Number(req.body?.tournament_id || 1);
      const standings = await calculateStandings(db, tournamentId);
      await recordAuditLog(db, {
        userId: req.adminUser!.id,
        action: 'recalculate_standings',
        entityType: 'tournament',
        entityId: tournamentId,
      });
      res.json({ standings });
    })
  );

  router.get(
    '/admin/point-adjustments',
    requireAdmin,
    asyncHandler(async (req, res) => {
      const tournamentId = Number(req.query.tournament_id || 1);
      const rows = await db
        .select({
          id: pointAdjustments.id,
          tournament_id: pointAdjustments.tournamentId,
          team_id: pointAdjustments.teamId,
          team_name: teams.name,
          team_short_name: teams.shortName,
          points: pointAdjustments.points,
          reason: pointAdjustments.reason,
          created_at: pointAdjustments.createdAt,
        })
        .from(pointAdjustments)
        .innerJoin(teams, eq(teams.id, pointAdjustments.teamId))
        .where(eq(pointAdjustments.tournamentId, tournamentId))
        .orderBy(desc(pointAdjustments.createdAt));
      res.json(rows);
    })
  );

  router.post(
    '/admin/point-adjustments',
    requireAdmin,
    asyncHandler(async (req: AuthRequest, res) => {
      const tournamentId = Number(req.body?.tournament_id || 1);
      const teamId = Number(req.body?.team_id);
      const points = Number(req.body?.points);
      const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';

      if (!Number.isInteger(teamId) || !Number.isInteger(points) || points === 0 || !reason) {
        res.status(422).json({ error: 'Team, non-zero integer points, and a mandatory reason are required.' });
        return;
      }

      const [created] = await db
        .insert(pointAdjustments)
        .values({
          tournamentId,
          teamId,
          points,
          reason,
          createdBy: req.adminUser!.id,
        })
        .returning();

      const standings = await calculateStandings(db, tournamentId);
      await recordAuditLog(db, {
        userId: req.adminUser!.id,
        action: 'point_adjustment',
        entityType: 'point_adjustment',
        entityId: created.id,
        newValues: created,
      });
      res.status(201).json({
        adjustment: {
          id: created.id,
          tournament_id: created.tournamentId,
          team_id: created.teamId,
          points: created.points,
          reason: created.reason,
          created_at: created.createdAt,
        },
        standings,
      });
    })
  );

  // Announcements CRUD
  router.get(
    '/admin/announcements',
    requireAdmin,
    asyncHandler(async (req, res) => {
      const tournamentId = Number(req.query.tournament_id || 1);
      const rows = await db
        .select()
        .from(announcements)
        .where(eq(announcements.tournamentId, tournamentId))
        .orderBy(desc(announcements.publishedAt), desc(announcements.id));
      res.json(rows.map(toAnnouncementDto));
    })
  );

  router.post(
    '/admin/announcements',
    requireAdmin,
    asyncHandler(async (req: AuthRequest, res) => {
      const tournamentId = Number(req.body?.tournament_id || 1);
      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
      const priority = ['low', 'normal', 'high', 'urgent'].includes(req.body?.priority) ? req.body.priority : 'normal';
      const status = req.body?.status === 'draft' ? 'draft' : 'published';
      const publishedAt =
        typeof req.body?.published_at === 'string' && req.body.published_at
          ? req.body.published_at
          : new Date().toISOString();

      if (!title || !content) {
        res.status(422).json({ error: 'Title and content are required.' });
        return;
      }

      const [created] = await db
        .insert(announcements)
        .values({ tournamentId, title, content, priority, status, publishedAt })
        .returning();

      const dto = toAnnouncementDto(created);
      await recordAuditLog(db, {
        userId: req.adminUser!.id,
        action: 'create_announcement',
        entityType: 'announcement',
        entityId: created.id,
        newValues: dto,
      });
      res.status(201).json(dto);
    })
  );

  router.put(
    '/admin/announcements/:id',
    requireAdmin,
    asyncHandler(async (req: AuthRequest, res) => {
      const id = parseIntParam(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid announcement ID.' });
        return;
      }
      const [existing] = await db.select().from(announcements).where(eq(announcements.id, id)).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Announcement not found.' });
        return;
      }

      const title =
        typeof req.body?.title === 'string' && req.body.title.trim() ? req.body.title.trim() : existing.title;
      const content =
        typeof req.body?.content === 'string' && req.body.content.trim() ? req.body.content.trim() : existing.content;
      const priority = ['low', 'normal', 'high', 'urgent'].includes(req.body?.priority)
        ? req.body.priority
        : existing.priority;
      const status = ['draft', 'published'].includes(req.body?.status) ? req.body.status : existing.status;
      const publishedAt =
        typeof req.body?.published_at === 'string' && req.body.published_at
          ? req.body.published_at
          : existing.publishedAt;

      const [updated] = await db
        .update(announcements)
        .set({ title, content, priority, status, publishedAt, updatedAt: new Date() })
        .where(eq(announcements.id, id))
        .returning();

      const dto = toAnnouncementDto(updated);
      await recordAuditLog(db, {
        userId: req.adminUser!.id,
        action: 'update_announcement',
        entityType: 'announcement',
        entityId: id,
        oldValues: toAnnouncementDto(existing),
        newValues: dto,
      });
      res.json(dto);
    })
  );

  router.delete(
    '/admin/announcements/:id',
    requireAdmin,
    asyncHandler(async (req: AuthRequest, res) => {
      const id = parseIntParam(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid announcement ID.' });
        return;
      }
      const [existing] = await db.select().from(announcements).where(eq(announcements.id, id)).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Announcement not found.' });
        return;
      }
      await db.delete(announcements).where(eq(announcements.id, id));
      await recordAuditLog(db, {
        userId: req.adminUser!.id,
        action: 'delete_announcement',
        entityType: 'announcement',
        entityId: id,
        oldValues: toAnnouncementDto(existing),
      });
      res.json({ message: 'Announcement deleted.' });
    })
  );

  // Tournament Settings
  router.put(
    '/admin/settings',
    requireAdmin,
    asyncHandler(async (req: AuthRequest, res) => {
      const tournamentId = Number(req.body?.tournament_id || 1);
      const [existing] = await db.select().from(tournaments).where(eq(tournaments.id, tournamentId)).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Tournament not found.' });
        return;
      }

      const name = typeof req.body?.name === 'string' && req.body.name.trim() ? req.body.name.trim() : existing.name;
      const logo =
        req.body?.logo !== undefined ? sanitizeImageUrl(req.body.logo) ?? existing.logo ?? '/icon.svg' : existing.logo;
      const season =
        typeof req.body?.season === 'string' && req.body.season.trim() ? req.body.season.trim() : existing.season;
      const format = ['single_round_robin', 'double_round_robin'].includes(req.body?.format)
        ? req.body.format
        : existing.format;
      const maxTeams = Number.isInteger(Number(req.body?.max_teams)) ? Number(req.body.max_teams) : existing.maxTeams;
      const startDate = req.body?.start_date !== undefined ? req.body.start_date : existing.startDate;
      const endDate = req.body?.end_date !== undefined ? req.body.end_date : existing.endDate;
      const pointsWin = Number.isInteger(Number(req.body?.points_win)) ? Number(req.body.points_win) : existing.pointsWin;
      const pointsDraw = Number.isInteger(Number(req.body?.points_draw))
        ? Number(req.body.points_draw)
        : existing.pointsDraw;
      const pointsLoss = Number.isInteger(Number(req.body?.points_loss))
        ? Number(req.body.points_loss)
        : existing.pointsLoss;
      const tieBreakH2H =
        req.body?.tie_break_head_to_head !== undefined
          ? req.body.tie_break_head_to_head
            ? 1
            : 0
          : existing.tieBreakHeadToHead;
      const status = ['draft', 'upcoming', 'in_progress', 'completed'].includes(req.body?.status)
        ? req.body.status
        : existing.status;
      const defaultLanguage = ['en', 'fr', 'ar'].includes(req.body?.default_language)
        ? req.body.default_language
        : existing.defaultLanguage;
      const timezone =
        typeof req.body?.timezone === 'string' && req.body.timezone.trim()
          ? req.body.timezone.trim()
          : existing.timezone;

      const rules = req.body?.rules ? JSON.stringify(req.body.rules) : existing.rules;
      const socialLinks = req.body?.social_links ? JSON.stringify(req.body.social_links) : existing.socialLinks;

      const [updated] = await db
        .update(tournaments)
        .set({
          name,
          logo,
          season,
          format,
          maxTeams,
          startDate,
          endDate,
          pointsWin,
          pointsDraw,
          pointsLoss,
          tieBreakHeadToHead: tieBreakH2H,
          rules,
          status,
          defaultLanguage,
          timezone,
          socialLinks,
          updatedAt: new Date(),
        })
        .where(eq(tournaments.id, tournamentId))
        .returning();

      const dto = toTournamentDto(updated);
      await recordAuditLog(db, {
        userId: req.adminUser!.id,
        action: 'update_settings',
        entityType: 'tournament',
        entityId: tournamentId,
        oldValues: toTournamentDto(existing),
        newValues: dto,
      });
      res.json(dto);
    })
  );

  router.get(
    '/admin/audit-logs',
    requireAdmin,
    asyncHandler(async (_req, res) => {
      const rows = await db
        .select({
          id: auditLogs.id,
          user_id: auditLogs.userId,
          action: auditLogs.action,
          entity_type: auditLogs.entityType,
          entity_id: auditLogs.entityId,
          old_values: auditLogs.oldValues,
          new_values: auditLogs.newValues,
          created_at: auditLogs.createdAt,
          user_email: users.email,
        })
        .from(auditLogs)
        .leftJoin(users, eq(users.id, auditLogs.userId))
        .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
        .limit(50);

      res.json(rows);
    })
  );

  return router;
}
