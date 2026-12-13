import { asc, eq } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { AppDatabase } from '../../src/db/index.ts';
import { matchdays, matches, teams } from '../../src/db/schema.ts';
import { calculateStandings } from './StandingsService.ts';

export async function calculateTournamentStatistics(db: AppDatabase, tournamentId: number) {
  try {
    const standings = await calculateStandings(db, tournamentId);

    const homeTeams = alias(teams, 'home_teams');
    const awayTeams = alias(teams, 'away_teams');

    const matchRows = await db
      .select({
        id: matches.id,
        tournament_id: matches.tournamentId,
        matchday_id: matches.matchdayId,
        matchday_number: matchdays.number,
        home_team_id: matches.homeTeamId,
        away_team_id: matches.awayTeamId,
        home_score: matches.homeScore,
        away_score: matches.awayScore,
        status: matches.status,
        match_datetime: matches.matchDatetime,
        notes: matches.notes,
        home_team_name: homeTeams.name,
        home_short_name: homeTeams.shortName,
        home_logo: homeTeams.logo,
        away_team_name: awayTeams.name,
        away_short_name: awayTeams.shortName,
        away_logo: awayTeams.logo,
      })
      .from(matches)
      .innerJoin(matchdays, eq(matchdays.id, matches.matchdayId))
      .innerJoin(homeTeams, eq(homeTeams.id, matches.homeTeamId))
      .innerJoin(awayTeams, eq(awayTeams.id, matches.awayTeamId))
      .where(eq(matches.tournamentId, tournamentId))
      .orderBy(asc(matchdays.number), asc(matches.matchDatetime), asc(matches.id));

    const formattedMatches = matchRows.map((m) => ({
      ...m,
      home_logo: m.home_logo ?? '',
      away_logo: m.away_logo ?? '',
    }));

    const completed = formattedMatches.filter(
      (m) => m.status === 'completed' && m.home_score !== null && m.away_score !== null
    );
    const scheduled = formattedMatches.filter((m) => m.status === 'scheduled' || m.status === 'in_progress');
    const postponed = formattedMatches.filter((m) => m.status === 'postponed');
    const cancelled = formattedMatches.filter((m) => m.status === 'cancelled');

    let totalGoals = 0;
    let totalVictories = 0;
    let totalDraws = 0;
    let highestScoringMatch: ((typeof completed)[0] & { total_goals: number }) | null = null;
    let biggestVictory: ((typeof completed)[0] & { margin: number }) | null = null;

    const goalsByMatchdayMap = new Map<number, { matchday: number; goals: number; matches: number }>();

    for (const m of completed) {
      const hs = m.home_score ?? 0;
      const as = m.away_score ?? 0;
      const sum = hs + as;
      const margin = Math.abs(hs - as);
      totalGoals += sum;

      if (hs === as) {
        totalDraws += 1;
      } else {
        totalVictories += 1;
      }

      if (!highestScoringMatch || sum > highestScoringMatch.total_goals) {
        highestScoringMatch = { ...m, total_goals: sum };
      }

      if (margin > 0 && (!biggestVictory || margin > biggestVictory.margin)) {
        biggestVictory = { ...m, margin };
      }

      const mdEntry = goalsByMatchdayMap.get(m.matchday_number) ?? {
        matchday: m.matchday_number,
        goals: 0,
        matches: 0,
      };
      mdEntry.goals += sum;
      mdEntry.matches += 1;
      goalsByMatchdayMap.set(m.matchday_number, mdEntry);
    }

    const currentStreak = new Map<number, number>();
    const bestStreak = new Map<number, number>();

    for (const m of completed) {
      const hs = m.home_score ?? 0;
      const as = m.away_score ?? 0;
      if (hs > as) {
        const next = (currentStreak.get(m.home_team_id) ?? 0) + 1;
        currentStreak.set(m.home_team_id, next);
        bestStreak.set(m.home_team_id, Math.max(bestStreak.get(m.home_team_id) ?? 0, next));
        currentStreak.set(m.away_team_id, 0);
      } else if (as > hs) {
        const next = (currentStreak.get(m.away_team_id) ?? 0) + 1;
        currentStreak.set(m.away_team_id, next);
        bestStreak.set(m.away_team_id, Math.max(bestStreak.get(m.away_team_id) ?? 0, next));
        currentStreak.set(m.home_team_id, 0);
      } else {
        currentStreak.set(m.home_team_id, 0);
        currentStreak.set(m.away_team_id, 0);
      }
    }

    let longestWinningStreak: {
      team_id: number;
      name: string;
      short_name: string;
      logo: string;
      streak: number;
    } | null = null;
    for (const s of standings) {
      const streak = bestStreak.get(s.team_id) ?? 0;
      if (streak > 0 && (!longestWinningStreak || streak > longestWinningStreak.streak)) {
        longestWinningStreak = {
          team_id: s.team_id,
          name: s.name,
          short_name: s.short_name,
          logo: s.logo,
          streak,
        };
      }
    }

    const mostAttackingTeam =
      standings.length > 0
        ? [...standings].sort((a, b) => b.goals_for - a.goals_for || b.goal_difference - a.goal_difference)[0]
        : null;

    const playedStandings = standings.filter((s) => s.played > 0);
    const bestDefensiveTeam =
      playedStandings.length > 0
        ? [...playedStandings].sort(
            (a, b) => a.goals_against - b.goals_against || b.goal_difference - a.goal_difference
          )[0]
        : null;

    const mostVictoriesTeam =
      standings.length > 0 ? [...standings].sort((a, b) => b.wins - a.wins || b.points - a.points)[0] : null;

    const mostDefeatsTeam =
      standings.length > 0 ? [...standings].sort((a, b) => b.losses - a.losses || a.points - b.points)[0] : null;

    const totalMatches = formattedMatches.length;
    const completedCount = completed.length;
    const remainingCount = scheduled.length + postponed.length;
    const avgGoalsPerMatch = completedCount > 0 ? Number((totalGoals / completedCount).toFixed(2)) : 0;
    const completionPercentage = totalMatches > 0 ? Number(((completedCount / totalMatches) * 100).toFixed(1)) : 0;

    return {
      total_teams: standings.length,
      total_matches: totalMatches,
      completed_matches: completedCount,
      remaining_matches: remainingCount,
      postponed_matches: postponed.length,
      cancelled_matches: cancelled.length,
      completion_percentage: completionPercentage,
      total_goals: totalGoals,
      avg_goals_per_match: avgGoalsPerMatch,
      total_victories: totalVictories,
      total_draws: totalDraws,
      most_attacking_team: mostAttackingTeam,
      best_defensive_team: bestDefensiveTeam,
      most_victories_team: mostVictoriesTeam,
      most_defeats_team: mostDefeatsTeam,
      highest_scoring_match: highestScoringMatch,
      biggest_victory: biggestVictory,
      longest_winning_streak: longestWinningStreak,
      goals_by_matchday: Array.from(goalsByMatchdayMap.values()).sort((a, b) => a.matchday - b.matchday),
      team_comparison: standings.map((s) => ({
        team_id: s.team_id,
        name: s.short_name,
        full_name: s.name,
        points: s.points,
        goals_for: s.goals_for,
        goals_against: s.goals_against,
        goal_difference: s.goal_difference,
        wins: s.wins,
        draws: s.draws,
        losses: s.losses,
      })),
      outcome_distribution: [
        { name: 'Victories', value: totalVictories },
        { name: 'Draws', value: totalDraws },
      ],
    };
  } catch (error) {
    if (error instanceof Error && error.message === 'Tournament not found') {
      throw error;
    }
    console.error('Failed to calculate tournament statistics:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
