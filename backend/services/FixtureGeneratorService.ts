import { and, asc, eq, sql } from 'drizzle-orm';
import type { AppDatabase } from '../../src/db/index.ts';
import { matchdays, matches, teams, tournaments } from '../../src/db/schema.ts';

export interface GeneratedFixture {
  matchdayNumber: number;
  homeTeamId: number;
  awayTeamId: number;
  matchDatetime: string;
}

export interface FixtureGenerationOptions {
  format: 'single_round_robin' | 'double_round_robin';
  startDate: string;
  daysBetweenMatchdays?: number;
  fixedFirstRoundPairs?: Array<[number, number]>;
}

export function generateRoundRobinFixtures(
  teamIds: number[],
  options: FixtureGenerationOptions
): GeneratedFixture[] {
  if (teamIds.length < 2 || teamIds.length % 2 !== 0) {
    throw new Error('Round-robin fixture generation requires an even number of teams (minimum 2).');
  }

  const n = teamIds.length;
  const half = n / 2;
  const totalRoundsFirstLeg = n - 1;
  const daysGap = options.daysBetweenMatchdays ?? 7;

  let ordered: number[];
  if (options.fixedFirstRoundPairs && options.fixedFirstRoundPairs.length === half) {
    ordered = new Array<number>(n);
    const seen = new Set<number>();
    for (let i = 0; i < half; i++) {
      const [h, a] = options.fixedFirstRoundPairs[i];
      if (h === a || seen.has(h) || seen.has(a)) {
        throw new Error('Invalid fixed first round pairs: duplicate or self-match detected.');
      }
      seen.add(h);
      seen.add(a);
      ordered[i] = h;
      ordered[n - 1 - i] = a;
    }
    if (seen.size !== n) {
      throw new Error('Fixed first round pairs do not cover all teams.');
    }
  } else {
    ordered = [...teamIds];
  }

  const fixed = ordered[0];
  let rotating = ordered.slice(1);
  const firstLegRounds: Array<Array<[number, number]>> = [];

  for (let round = 0; round < totalRoundsFirstLeg; round++) {
    const circle = [fixed, ...rotating];
    const roundPairs: Array<[number, number]> = [];

    for (let i = 0; i < half; i++) {
      let t1 = circle[i];
      let t2 = circle[n - 1 - i];

      if (!(round === 0 && options.fixedFirstRoundPairs)) {
        if (i === 0) {
          if (round % 2 === 1) {
            [t1, t2] = [t2, t1];
          }
        } else if ((round + i) % 2 === 1) {
          [t1, t2] = [t2, t1];
        }
      }

      roundPairs.push([t1, t2]);
    }

    firstLegRounds.push(roundPairs);
    const last = rotating[rotating.length - 1];
    rotating = [last, ...rotating.slice(0, rotating.length - 1)];
  }

  const allRounds: Array<Array<[number, number]>> = [...firstLegRounds];
  if (options.format === 'double_round_robin') {
    for (const roundPairs of firstLegRounds) {
      allRounds.push(roundPairs.map(([h, a]) => [a, h]));
    }
  }

  const baseDate = new Date(`${options.startDate}T18:00:00Z`);
  if (Number.isNaN(baseDate.getTime())) {
    throw new Error('Invalid start date for fixture generation.');
  }

  const fixtures: GeneratedFixture[] = [];
  allRounds.forEach((pairs, roundIdx) => {
    const matchdayNumber = roundIdx + 1;
    const dayDate = new Date(baseDate.getTime() + roundIdx * daysGap * 24 * 60 * 60 * 1000);
    const dateStr = dayDate.toISOString().slice(0, 10);

    pairs.forEach(([homeTeamId, awayTeamId], matchIdx) => {
      const hour = 15 + matchIdx;
      const hh = String(hour).padStart(2, '0');
      fixtures.push({
        matchdayNumber,
        homeTeamId,
        awayTeamId,
        matchDatetime: `${dateStr}T${hh}:00:00Z`,
      });
    });
  });

  return fixtures;
}

export async function previewTournamentFixtures(
  db: AppDatabase,
  tournamentId: number,
  options: { format?: 'single_round_robin' | 'double_round_robin'; startDate?: string; daysBetweenMatchdays?: number }
) {
  const [tournament] = await db
    .select({ id: tournaments.id, format: tournaments.format, startDate: tournaments.startDate })
    .from(tournaments)
    .where(eq(tournaments.id, tournamentId))
    .limit(1);

  if (!tournament) {
    throw new Error('Tournament not found');
  }

  const teamRows = await db
    .select({
      id: teams.id,
      name: teams.name,
      short_name: teams.shortName,
      logo: teams.logo,
    })
    .from(teams)
    .where(and(eq(teams.tournamentId, tournamentId), eq(teams.status, 'active')))
    .orderBy(asc(teams.id));

  if (teamRows.length < 2 || teamRows.length % 2 !== 0) {
    throw new Error('An even number of active teams is required to generate fixtures.');
  }

  const format =
    options.format ?? (tournament.format === 'double_round_robin' ? 'double_round_robin' : 'single_round_robin');
  const startDate = options.startDate ?? tournament.startDate ?? '2026-12-12';
  const fixtures = generateRoundRobinFixtures(
    teamRows.map((t) => t.id),
    { format, startDate, daysBetweenMatchdays: options.daysBetweenMatchdays ?? 7 }
  );

  const teamMap = new Map(teamRows.map((t) => [t.id, { ...t, logo: t.logo ?? '' }]));
  return {
    totalMatchdays: format === 'double_round_robin' ? (teamRows.length - 1) * 2 : teamRows.length - 1,
    totalMatches: fixtures.length,
    matchesPerMatchday: teamRows.length / 2,
    fixtures: fixtures.map((f) => ({
      ...f,
      homeTeam: teamMap.get(f.homeTeamId),
      awayTeam: teamMap.get(f.awayTeamId),
    })),
  };
}

export async function saveGeneratedFixtures(
  db: AppDatabase,
  tournamentId: number,
  options: {
    format?: 'single_round_robin' | 'double_round_robin';
    startDate?: string;
    daysBetweenMatchdays?: number;
    customMatchDatetimes?: Record<string, string>;
  }
) {
  const [completedCountRow] = await db
    .select({ cnt: sql<number>`COUNT(*)` })
    .from(matches)
    .where(and(eq(matches.tournamentId, tournamentId), eq(matches.status, 'completed')));

  if (Number(completedCountRow?.cnt ?? 0) > 0) {
    throw new Error('Cannot regenerate schedule while completed match results already exist.');
  }

  const [tournament] = await db
    .select({ id: tournaments.id, format: tournaments.format, startDate: tournaments.startDate })
    .from(tournaments)
    .where(eq(tournaments.id, tournamentId))
    .limit(1);

  if (!tournament) {
    throw new Error('Tournament not found');
  }

  const teamRows = await db
    .select({ id: teams.id })
    .from(teams)
    .where(and(eq(teams.tournamentId, tournamentId), eq(teams.status, 'active')))
    .orderBy(asc(teams.id));

  if (teamRows.length < 2 || teamRows.length % 2 !== 0) {
    throw new Error('An even number of active teams is required to generate fixtures.');
  }

  const format =
    options.format ?? (tournament.format === 'double_round_robin' ? 'double_round_robin' : 'single_round_robin');
  const startDate = options.startDate ?? tournament.startDate ?? '2026-12-12';
  const fixtures = generateRoundRobinFixtures(
    teamRows.map((t) => t.id),
    { format, startDate, daysBetweenMatchdays: options.daysBetweenMatchdays ?? 7 }
  );

  const totalMatchdays = format === 'double_round_robin' ? (teamRows.length - 1) * 2 : teamRows.length - 1;
  const baseDate = new Date(`${startDate}T00:00:00Z`);
  const daysGap = options.daysBetweenMatchdays ?? 7;

  await db.transaction(async (tx) => {
    await tx.delete(matches).where(eq(matches.tournamentId, tournamentId));
    await tx.delete(matchdays).where(eq(matchdays.tournamentId, tournamentId));
    await tx
      .update(tournaments)
      .set({ format, updatedAt: new Date() })
      .where(eq(tournaments.id, tournamentId));

    const matchdayValues = Array.from({ length: totalMatchdays }, (_, i) => {
      const md = i + 1;
      const mdDate = new Date(baseDate.getTime() + i * daysGap * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      return {
        tournamentId,
        number: md,
        startDate: mdDate,
        endDate: mdDate,
        status: 'upcoming',
        isCurrent: md === 1 ? 1 : 0,
      };
    });

    const insertedMatchdays = await tx.insert(matchdays).values(matchdayValues).returning();
    const matchdayMap = new Map(insertedMatchdays.map((md) => [md.number, md.id]));

    await tx.insert(matches).values(
      fixtures.map((f) => {
        const key = `${f.matchdayNumber}-${f.homeTeamId}-${f.awayTeamId}`;
        const dt = options.customMatchDatetimes?.[key] ?? f.matchDatetime;
        return {
          tournamentId,
          matchdayId: matchdayMap.get(f.matchdayNumber)!,
          homeTeamId: f.homeTeamId,
          awayTeamId: f.awayTeamId,
          homeScore: null,
          awayScore: null,
          matchDatetime: dt,
          status: 'scheduled',
        };
      })
    );
  });

  return { totalMatchdays, totalMatches: fixtures.length };
}
