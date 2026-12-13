import { and, asc, eq, isNotNull, sql } from 'drizzle-orm';
import type { AppDatabase } from '../../src/db/index.ts';
import { matchdays, matches, pointAdjustments, teams, tournaments } from '../../src/db/schema.ts';

export type MatchOutcome = 'W' | 'D' | 'L';

export interface TeamStanding {
  position: number;
  team_id: number;
  name: string;
  short_name: string;
  logo: string;
  gamer_name: string;
  gaming_username: string | null;
  status: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goals_for: number;
  goals_against: number;
  goal_difference: number;
  adjustment_points: number;
  points: number;
  win_percentage: number;
  form: MatchOutcome[];
  history: Array<{
    matchday: number;
    points: number;
    cumulative_points: number;
    goal_difference: number;
  }>;
}

export async function calculateStandings(db: AppDatabase, tournamentId: number): Promise<TeamStanding[]> {
  try {
    const [tournament] = await db
      .select({
        id: tournaments.id,
        pointsWin: tournaments.pointsWin,
        pointsDraw: tournaments.pointsDraw,
        pointsLoss: tournaments.pointsLoss,
        tieBreakHeadToHead: tournaments.tieBreakHeadToHead,
      })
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
        shortName: teams.shortName,
        logo: teams.logo,
        gamerName: teams.gamerName,
        gamingUsername: teams.gamingUsername,
        status: teams.status,
      })
      .from(teams)
      .where(eq(teams.tournamentId, tournamentId))
      .orderBy(asc(teams.id));

    const completedMatches = await db
      .select({
        id: matches.id,
        matchdayId: matches.matchdayId,
        matchdayNumber: matchdays.number,
        homeTeamId: matches.homeTeamId,
        awayTeamId: matches.awayTeamId,
        homeScore: matches.homeScore,
        awayScore: matches.awayScore,
        matchDatetime: matches.matchDatetime,
      })
      .from(matches)
      .innerJoin(matchdays, eq(matchdays.id, matches.matchdayId))
      .where(
        and(
          eq(matches.tournamentId, tournamentId),
          eq(matches.status, 'completed'),
          isNotNull(matches.homeScore),
          isNotNull(matches.awayScore)
        )
      )
      .orderBy(asc(matchdays.number), asc(matches.matchDatetime), asc(matches.id));

    const adjustments = await db
      .select({
        teamId: pointAdjustments.teamId,
        totalAdj: sql<number>`COALESCE(SUM(${pointAdjustments.points}), 0)`,
      })
      .from(pointAdjustments)
      .where(eq(pointAdjustments.tournamentId, tournamentId))
      .groupBy(pointAdjustments.teamId);

    const adjMap = new Map<number, number>(adjustments.map((a) => [a.teamId, Number(a.totalAdj || 0)]));

    const statsMap = new Map<number, TeamStanding>();
    for (const t of teamRows) {
      statsMap.set(t.id, {
        position: 0,
        team_id: t.id,
        name: t.name,
        short_name: t.shortName,
        logo: t.logo ?? '',
        gamer_name: t.gamerName,
        gaming_username: t.gamingUsername,
        status: t.status,
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        goals_for: 0,
        goals_against: 0,
        goal_difference: 0,
        adjustment_points: adjMap.get(t.id) ?? 0,
        points: adjMap.get(t.id) ?? 0,
        win_percentage: 0,
        form: [],
        history: [],
      });
    }

    const seenMatchIds = new Set<number>();
    const matchdayPerf = new Map<number, Map<number, { pts: number; gd: number }>>();

    for (const m of completedMatches) {
      if (seenMatchIds.has(m.id)) continue;
      seenMatchIds.add(m.id);

      const hs = m.homeScore!;
      const as = m.awayScore!;
      const home = statsMap.get(m.homeTeamId);
      const away = statsMap.get(m.awayTeamId);
      if (!home || !away) continue;

      home.played += 1;
      away.played += 1;
      home.goals_for += hs;
      home.goals_against += as;
      away.goals_for += as;
      away.goals_against += hs;

      let homePts = tournament.pointsDraw;
      let awayPts = tournament.pointsDraw;

      if (hs > as) {
        home.wins += 1;
        away.losses += 1;
        home.form.push('W');
        away.form.push('L');
        homePts = tournament.pointsWin;
        awayPts = tournament.pointsLoss;
      } else if (hs < as) {
        away.wins += 1;
        home.losses += 1;
        away.form.push('W');
        home.form.push('L');
        homePts = tournament.pointsLoss;
        awayPts = tournament.pointsWin;
      } else {
        home.draws += 1;
        away.draws += 1;
        home.form.push('D');
        away.form.push('D');
      }

      if (!matchdayPerf.has(home.team_id)) matchdayPerf.set(home.team_id, new Map());
      if (!matchdayPerf.has(away.team_id)) matchdayPerf.set(away.team_id, new Map());

      const hPrev = matchdayPerf.get(home.team_id)!.get(m.matchdayNumber) ?? { pts: 0, gd: 0 };
      matchdayPerf.get(home.team_id)!.set(m.matchdayNumber, {
        pts: hPrev.pts + homePts,
        gd: hPrev.gd + (hs - as),
      });

      const aPrev = matchdayPerf.get(away.team_id)!.get(m.matchdayNumber) ?? { pts: 0, gd: 0 };
      matchdayPerf.get(away.team_id)!.set(m.matchdayNumber, {
        pts: aPrev.pts + awayPts,
        gd: aPrev.gd + (as - hs),
      });
    }

    for (const s of statsMap.values()) {
      s.goal_difference = s.goals_for - s.goals_against;
      s.points =
        s.wins * tournament.pointsWin +
        s.draws * tournament.pointsDraw +
        s.losses * tournament.pointsLoss +
        s.adjustment_points;
      s.win_percentage = s.played > 0 ? Number(((s.wins / s.played) * 100).toFixed(1)) : 0;
      s.form = s.form.slice(-5);

      const perfByMd = matchdayPerf.get(s.team_id);
      if (perfByMd) {
        const sortedMds = Array.from(perfByMd.keys()).sort((a, b) => a - b);
        let cumulative = 0;
        for (const mdNum of sortedMds) {
          const entry = perfByMd.get(mdNum)!;
          cumulative += entry.pts;
          s.history.push({
            matchday: mdNum,
            points: entry.pts,
            cumulative_points: cumulative,
            goal_difference: entry.gd,
          });
        }
      }
    }

    const list = Array.from(statsMap.values());

    const computeH2H = (teamIds: number[]) => {
      const idSet = new Set(teamIds);
      const h2h = new Map<number, { pts: number; gd: number; gf: number }>();
      for (const id of teamIds) {
        h2h.set(id, { pts: 0, gd: 0, gf: 0 });
      }
      for (const m of completedMatches) {
        if (idSet.has(m.homeTeamId) && idSet.has(m.awayTeamId)) {
          const hs = m.homeScore!;
          const as = m.awayScore!;
          const h = h2h.get(m.homeTeamId)!;
          const a = h2h.get(m.awayTeamId)!;
          h.gf += hs;
          h.gd += hs - as;
          a.gf += as;
          a.gd += as - hs;
          if (hs > as) {
            h.pts += tournament.pointsWin;
            a.pts += tournament.pointsLoss;
          } else if (hs < as) {
            a.pts += tournament.pointsWin;
            h.pts += tournament.pointsLoss;
          } else {
            h.pts += tournament.pointsDraw;
            a.pts += tournament.pointsDraw;
          }
        }
      }
      return h2h;
    };

    list.sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.goal_difference !== a.goal_difference) return b.goal_difference - a.goal_difference;
      if (b.goals_for !== a.goals_for) return b.goals_for - a.goals_for;
      return a.name.localeCompare(b.name);
    });

    if (tournament.tieBreakHeadToHead) {
      let i = 0;
      while (i < list.length) {
        let j = i + 1;
        while (
          j < list.length &&
          list[j].points === list[i].points &&
          list[j].goal_difference === list[i].goal_difference &&
          list[j].goals_for === list[i].goals_for
        ) {
          j++;
        }
        if (j - i > 1) {
          const tiedGroup = list.slice(i, j);
          const h2h = computeH2H(tiedGroup.map((t) => t.team_id));
          tiedGroup.sort((a, b) => {
            const ha = h2h.get(a.team_id)!;
            const hb = h2h.get(b.team_id)!;
            if (hb.pts !== ha.pts) return hb.pts - ha.pts;
            if (hb.gd !== ha.gd) return hb.gd - ha.gd;
            if (hb.gf !== ha.gf) return hb.gf - ha.gf;
            return a.name.localeCompare(b.name);
          });
          list.splice(i, j - i, ...tiedGroup);
        }
        i = j;
      }
    }

    list.forEach((item, index) => {
      item.position = index + 1;
    });

    return list;
  } catch (error) {
    if (error instanceof Error && error.message === 'Tournament not found') {
      throw error;
    }
    console.error('Failed to calculate standings:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
