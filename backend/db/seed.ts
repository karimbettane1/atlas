import { eq, sql } from 'drizzle-orm';
import type { AppDatabase } from '../../src/db/index.ts';
import {
  announcements,
  matchdays,
  matches,
  settings,
  teams,
  tournaments,
} from '../../src/db/schema.ts';
import { createTeamCrestDataUri } from './teamCrests.ts';

interface SeedTeam {
  name: string;
  short_name: string;
  gamer_name: string;
  gaming_username: string;
}

export const OFFICIAL_TEAMS: SeedTeam[] = [
  { name: 'PSG', short_name: 'PSG', gamer_name: 'BOUTAHRI', gaming_username: 'BOUTAHRI' },
  { name: 'Inter Milan', short_name: 'INT', gamer_name: 'OUBLHAJ', gaming_username: 'OUBLHAJ' },
  { name: 'Napoli', short_name: 'NAP', gamer_name: 'EL AISSAOUI', gaming_username: 'EL AISSAOUI' },
  { name: 'AS Roma', short_name: 'ROM', gamer_name: 'SAKA MED', gaming_username: 'SAKA MED' },
  { name: 'AC Milan', short_name: 'MIL', gamer_name: 'TAMAHMACHT', gaming_username: 'TAMAHMACHT' },
  { name: 'Manchester City', short_name: 'MCI', gamer_name: 'REDOUANE', gaming_username: 'REDOUANE' },
  { name: 'Atletico Madrid', short_name: 'ATM', gamer_name: 'TASTAOUT', gaming_username: 'TASTAOUT' },
  { name: 'Benfica', short_name: 'BEN', gamer_name: 'KARIM', gaming_username: 'KARIM' },
  { name: 'Real Madrid', short_name: 'RMA', gamer_name: 'EL HOUARI', gaming_username: 'EL HOUARI' },
  { name: 'FC Barcelona', short_name: 'FCB', gamer_name: 'OUYACHOU', gaming_username: 'OUYACHOU' },
  { name: 'Borussia Dortmund', short_name: 'BVB', gamer_name: 'EL HALK', gaming_username: 'EL HALK' },
  { name: 'Juventus', short_name: 'JUV', gamer_name: 'YOUPI', gaming_username: 'YOUPI' },
  { name: 'Bayern Munich', short_name: 'BAY', gamer_name: 'ZGHIBI', gaming_username: 'ZGHIBI' },
  { name: 'Manchester United', short_name: 'MUN', gamer_name: 'ALI OUFKIR', gaming_username: 'ALI OUFKIR' },
  { name: 'Arsenal', short_name: 'ARS', gamer_name: 'NADIF', gaming_username: 'NADIF' },
  { name: 'Bayer Leverkusen', short_name: 'B04', gamer_name: 'ALI', gaming_username: 'ALI' },
];

export const MATCHDAY_1_RESULTS: Array<{ home: string; away: string; homeScore: number; awayScore: number }> = [
  { home: 'PSG', away: 'Inter Milan', homeScore: 0, awayScore: 0 },
  { home: 'Napoli', away: 'AS Roma', homeScore: 0, awayScore: 3 },
  { home: 'AC Milan', away: 'Manchester City', homeScore: 4, awayScore: 2 },
  { home: 'Atletico Madrid', away: 'Benfica', homeScore: 5, awayScore: 2 },
  { home: 'Real Madrid', away: 'FC Barcelona', homeScore: 0, awayScore: 1 },
  { home: 'Borussia Dortmund', away: 'Juventus', homeScore: 5, awayScore: 3 },
  { home: 'Bayern Munich', away: 'Manchester United', homeScore: 3, awayScore: 1 },
  { home: 'Arsenal', away: 'Bayer Leverkusen', homeScore: 0, awayScore: 4 },
];

export const MATCHDAY_2_PAIRINGS: Array<[string, string]> = [
  ['Atletico Madrid', 'Real Madrid'],
  ['FC Barcelona', 'Benfica'],
  ['AC Milan', 'Bayern Munich'],
  ['Manchester City', 'Manchester United'],
  ['Bayer Leverkusen', 'Inter Milan'],
  ['PSG', 'Arsenal'],
  ['AS Roma', 'Juventus'],
  ['Borussia Dortmund', 'Napoli'],
];

const MATCHDAY_3_PAIRINGS: Array<[string, string]> = [
  ['Atletico Madrid', 'FC Barcelona'],
  ['Real Madrid', 'Benfica'],
  ['AC Milan', 'Manchester United'],
  ['Bayern Munich', 'Manchester City'],
  ['Bayer Leverkusen', 'PSG'],
  ['Inter Milan', 'Arsenal'],
  ['AS Roma', 'Borussia Dortmund'],
  ['Juventus', 'Napoli'],
];

const GROUPS: [string[], string[], string[], string[]] = [
  ['Atletico Madrid', 'Real Madrid', 'FC Barcelona', 'Benfica'],
  ['AC Milan', 'Bayern Munich', 'Manchester City', 'Manchester United'],
  ['Bayer Leverkusen', 'Inter Milan', 'PSG', 'Arsenal'],
  ['AS Roma', 'Juventus', 'Borussia Dortmund', 'Napoli'],
];

export function buildComplete15MatchdaySchedule(): Array<Array<[string, string]>> {
  const rounds: Array<Array<[string, string]>> = [
    MATCHDAY_1_RESULTS.map((r) => [r.home, r.away]),
    MATCHDAY_2_PAIRINGS,
    MATCHDAY_3_PAIRINGS,
  ];

  const pairGroups = (g1: string[], g2: string[], flipOdd: boolean) => {
    const out: Array<Array<[string, string]>> = [];
    for (let shift = 0; shift < 4; shift++) {
      const pairs: Array<[string, string]> = [];
      for (let i = 0; i < 4; i++) {
        const a = g1[i];
        const b = g2[(i + shift) % 4];
        pairs.push((shift + i) % 2 === 1 && flipOdd ? [b, a] : [a, b]);
      }
      out.push(pairs);
    }
    return out;
  };

  const ab = pairGroups(GROUPS[0], GROUPS[1], true);
  const cd = pairGroups(GROUPS[2], GROUPS[3], true);
  for (let s = 0; s < 4; s++) rounds.push([...ab[s], ...cd[s]]);

  const ac = pairGroups(GROUPS[0], GROUPS[2], false);
  const bd = pairGroups(GROUPS[1], GROUPS[3], false);
  for (let s = 0; s < 4; s++) rounds.push([...ac[s], ...bd[s]]);

  const ad = pairGroups(GROUPS[0], GROUPS[3], true);
  const bc = pairGroups(GROUPS[1], GROUPS[2], true);
  for (let s = 0; s < 4; s++) rounds.push([...ad[s], ...bc[s]]);

  return rounds;
}

const DEFAULT_RULES = {
  format:
    'ATLAS LEAGUE features 16 clubs competing in a single round-robin league of 15 matchdays (8 matches per matchday, 120 matches total). Every team faces every other opponent once.',
  points:
    'Victory awards 3 points, Draw awards 1 point, and Defeat awards 0 points. Official standings are updated automatically upon match result validation.',
  ranking:
    'Teams are ranked by: 1) Total Points, 2) Goal Difference, 3) Goals Scored, 4) Head-to-Head record among tied clubs.',
  organization:
    'Matches are played on the official eFootball / FIFA tournament lobby settings (10-minute halves, standard squad rules, normal form condition). Home team creates the match room.',
  absence:
    'Players have a 15-minute grace window after the scheduled kickoff time. Unjustified absence results in an administrative 3-0 forfeit after steward review.',
  disconnection:
    'In case of network disconnection before the 60th minute, the remaining time is replayed preserving the exact aggregate score. After the 75th minute, the score stands unless mutually replayed.',
  fairPlay:
    'Time-wasting exploits, abusive messaging, or unsportsmanlike conduct are strictly prohibited and subject to point deductions by the Tournament Commissioner.',
  validation:
    'Both players must capture a screenshot of the final match screen. The tournament administrator validates and locks all official scores.',
};

let seededCompleted = false;
let seedInFlight: Promise<void> | null = null;

export async function seedInitialTournament(db: AppDatabase): Promise<void> {
  if (seededCompleted) return;
  if (seedInFlight) return seedInFlight;

  seedInFlight = (async () => {
    try {
      const existing = await db.select({ id: tournaments.id }).from(tournaments).limit(1);
      if (existing.length > 0) {
        seededCompleted = true;
        return;
      }

      await db.transaction(async (tx) => {
        const checkAgain = await tx.select({ id: tournaments.id }).from(tournaments).limit(1);
        if (checkAgain.length > 0) return;

        const [createdTournament] = await tx
          .insert(tournaments)
          .values({
            name: 'ATLAS LEAGUE',
            logo: '/icon.svg',
            season: '2026–2027',
            format: 'single_round_robin',
            maxTeams: 16,
            startDate: '2026-12-12',
            endDate: '2027-03-28',
            pointsWin: 3,
            pointsDraw: 1,
            pointsLoss: 0,
            tieBreakHeadToHead: 1,
            rules: JSON.stringify(DEFAULT_RULES),
            status: 'in_progress',
            defaultLanguage: 'en',
            timezone: 'Africa/Casablanca',
            socialLinks: JSON.stringify({
              discord: 'https://discord.gg/atlasleague',
              instagram: 'https://instagram.com/atlasleague',
              youtube: 'https://youtube.com/@atlasleague',
            }),
          })
          .returning();

        const tournamentId = createdTournament.id;

        const insertedTeams = await tx
          .insert(teams)
          .values(
            OFFICIAL_TEAMS.map((t) => ({
              tournamentId,
              name: t.name,
              shortName: t.short_name,
              logo: createTeamCrestDataUri(t.short_name, t.name),
              gamerName: t.gamer_name,
              gamingUsername: t.gaming_username,
              status: 'active',
            }))
          )
          .returning();

        const teamIdByName = new Map<string, number>();
        for (const t of insertedTeams) {
          teamIdByName.set(t.name, t.id);
        }

        const baseDate = new Date('2026-12-12T00:00:00Z');
        const matchdayValues = Array.from({ length: 15 }, (_, i) => {
          const md = i + 1;
          const dateStr = new Date(baseDate.getTime() + i * 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
          return {
            tournamentId,
            number: md,
            startDate: dateStr,
            endDate: dateStr,
            status: md === 1 ? 'completed' : 'upcoming',
            isCurrent: md === 2 ? 1 : 0,
          };
        });

        const insertedMatchdays = await tx.insert(matchdays).values(matchdayValues).returning();
        const matchdayIdByNum = new Map<number, number>();
        for (const md of insertedMatchdays) {
          matchdayIdByNum.set(md.number, md.id);
        }

        const md1ScoreMap = new Map<string, { homeScore: number; awayScore: number }>();
        for (const r of MATCHDAY_1_RESULTS) {
          md1ScoreMap.set(`${r.home}__${r.away}`, { homeScore: r.homeScore, awayScore: r.awayScore });
        }

        const rounds = buildComplete15MatchdaySchedule();
        const matchValues: Array<typeof matches.$inferInsert> = [];

        rounds.forEach((pairs, roundIdx) => {
          const mdNum = roundIdx + 1;
          const mdId = matchdayIdByNum.get(mdNum)!;
          const dateStr = new Date(baseDate.getTime() + roundIdx * 7 * 24 * 60 * 60 * 1000)
            .toISOString()
            .slice(0, 10);

          pairs.forEach(([homeName, awayName], matchIdx) => {
            const homeTeamId = teamIdByName.get(homeName)!;
            const awayTeamId = teamIdByName.get(awayName)!;
            const matchDatetime =
              mdNum === 2 ? `${dateStr}T21:00:00Z` : `${dateStr}T${String(15 + matchIdx).padStart(2, '0')}:00:00Z`;

            if (mdNum === 1) {
              const score = md1ScoreMap.get(`${homeName}__${awayName}`)!;
              matchValues.push({
                tournamentId,
                matchdayId: mdId,
                homeTeamId,
                awayTeamId,
                homeScore: score.homeScore,
                awayScore: score.awayScore,
                matchDatetime,
                status: 'completed',
                notes: 'Opening Matchday — Official Validated Score',
              });
            } else {
              matchValues.push({
                tournamentId,
                matchdayId: mdId,
                homeTeamId,
                awayTeamId,
                homeScore: null,
                awayScore: null,
                matchDatetime,
                status: 'scheduled',
                notes: null,
              });
            }
          });
        });

        await tx.insert(matches).values(matchValues);

        await tx.insert(announcements).values([
          {
            tournamentId,
            title: 'Matchday 1 Complete — High-Scoring Opening Night',
            content:
              'ATLAS LEAGUE kicked off on December 12 with 33 goals across 8 fixtures. Bayer Leverkusen, Atletico Madrid, AS Roma, AC Milan, Borussia Dortmund, Bayern Munich, and FC Barcelona opened with decisive victories while PSG and Inter Milan shared the points.',
            priority: 'high',
            status: 'published',
            publishedAt: '2026-12-12T23:30:00Z',
          },
          {
            tournamentId,
            title: 'Matchday 2 Kickoff Schedule Confirmed — 21:00',
            content:
              'All 8 Matchday 2 fixtures are locked for December 19, 2026 at 21:00. Home clubs are reminded to open official tournament lobbies 10 minutes prior to kickoff.',
            priority: 'normal',
            status: 'published',
            publishedAt: '2026-12-13T09:00:00Z',
          },
          {
            tournamentId,
            title: 'Official 16-Club Lineup & Crests Confirmed',
            content:
              'All 16 participating clubs and players are officially registered with verified club crests for Season 2026–2027.',
            priority: 'low',
            status: 'published',
            publishedAt: '2026-12-11T16:00:00Z',
          },
        ]);

        await tx
          .insert(settings)
          .values({ key: 'active_tournament_id', value: String(tournamentId) })
          .onConflictDoUpdate({
            target: settings.key,
            set: { value: sql`excluded.value`, updatedAt: new Date() },
          });
      });

      seededCompleted = true;
    } finally {
      seedInFlight = null;
    }
  })();

  return seedInFlight;
}

export async function resetSeedStateForTests() {
  seededCompleted = false;
  seedInFlight = null;
}

export { eq };
