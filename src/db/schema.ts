import { relations } from 'drizzle-orm';
import {
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  role: text('role').notNull().default('admin'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const tournaments = pgTable('tournaments', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  logo: text('logo'),
  season: text('season').notNull().default('2026-2027'),
  format: text('format').notNull().default('single_round_robin'),
  maxTeams: integer('max_teams').notNull().default(16),
  startDate: text('start_date'),
  endDate: text('end_date'),
  pointsWin: integer('points_win').notNull().default(3),
  pointsDraw: integer('points_draw').notNull().default(1),
  pointsLoss: integer('points_loss').notNull().default(0),
  tieBreakHeadToHead: integer('tie_break_head_to_head').notNull().default(1),
  rules: text('rules').notNull().default('{}'),
  status: text('status').notNull().default('in_progress'),
  defaultLanguage: text('default_language').notNull().default('en'),
  timezone: text('timezone').notNull().default('Africa/Casablanca'),
  socialLinks: text('social_links').notNull().default('{}'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const teams = pgTable(
  'teams',
  {
    id: serial('id').primaryKey(),
    tournamentId: integer('tournament_id')
      .notNull()
      .references(() => tournaments.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    shortName: text('short_name').notNull(),
    logo: text('logo'),
    gamerName: text('gamer_name').notNull(),
    gamingUsername: text('gaming_username'),
    status: text('status').notNull().default('active'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('uq_teams_tournament_name').on(table.tournamentId, table.name),
    index('idx_teams_tournament').on(table.tournamentId),
  ]
);

export const matchdays = pgTable(
  'matchdays',
  {
    id: serial('id').primaryKey(),
    tournamentId: integer('tournament_id')
      .notNull()
      .references(() => tournaments.id, { onDelete: 'cascade' }),
    number: integer('number').notNull(),
    startDate: text('start_date'),
    endDate: text('end_date'),
    status: text('status').notNull().default('upcoming'),
    isCurrent: integer('is_current').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('uq_matchdays_tournament_num').on(table.tournamentId, table.number),
    index('idx_matchdays_tournament').on(table.tournamentId, table.number),
  ]
);

export const matches = pgTable(
  'matches',
  {
    id: serial('id').primaryKey(),
    tournamentId: integer('tournament_id')
      .notNull()
      .references(() => tournaments.id, { onDelete: 'cascade' }),
    matchdayId: integer('matchday_id')
      .notNull()
      .references(() => matchdays.id, { onDelete: 'cascade' }),
    homeTeamId: integer('home_team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'restrict' }),
    awayTeamId: integer('away_team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'restrict' }),
    homeScore: integer('home_score'),
    awayScore: integer('away_score'),
    matchDatetime: text('match_datetime'),
    status: text('status').notNull().default('scheduled'),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_matches_tournament_status').on(table.tournamentId, table.status),
    index('idx_matches_matchday').on(table.matchdayId),
    index('idx_matches_teams').on(table.homeTeamId, table.awayTeamId),
  ]
);

export const pointAdjustments = pgTable(
  'point_adjustments',
  {
    id: serial('id').primaryKey(),
    tournamentId: integer('tournament_id')
      .notNull()
      .references(() => tournaments.id, { onDelete: 'cascade' }),
    teamId: integer('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    points: integer('points').notNull(),
    reason: text('reason').notNull(),
    createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_point_adj_tournament').on(table.tournamentId, table.teamId)]
);

export const announcements = pgTable(
  'announcements',
  {
    id: serial('id').primaryKey(),
    tournamentId: integer('tournament_id')
      .notNull()
      .references(() => tournaments.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    content: text('content').notNull(),
    priority: text('priority').notNull().default('normal'),
    status: text('status').notNull().default('published'),
    publishedAt: text('published_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_announcements_tournament').on(table.tournamentId, table.status)]
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: integer('entity_id'),
    oldValues: text('old_values'),
    newValues: text('new_values'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_audit_logs_created').on(table.createdAt)]
);

export const settings = pgTable('settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  value: text('value').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const tournamentsRelations = relations(tournaments, ({ many }) => ({
  teams: many(teams),
  matchdays: many(matchdays),
  matches: many(matches),
  announcements: many(announcements),
  pointAdjustments: many(pointAdjustments),
}));

export const teamsRelations = relations(teams, ({ one }) => ({
  tournament: one(tournaments, {
    fields: [teams.tournamentId],
    references: [tournaments.id],
  }),
}));

export const matchdaysRelations = relations(matchdays, ({ one, many }) => ({
  tournament: one(tournaments, {
    fields: [matchdays.tournamentId],
    references: [tournaments.id],
  }),
  matches: many(matches),
}));

export const matchesRelations = relations(matches, ({ one }) => ({
  tournament: one(tournaments, {
    fields: [matches.tournamentId],
    references: [tournaments.id],
  }),
  matchday: one(matchdays, {
    fields: [matches.matchdayId],
    references: [matchdays.id],
  }),
  homeTeam: one(teams, {
    fields: [matches.homeTeamId],
    references: [teams.id],
  }),
  awayTeam: one(teams, {
    fields: [matches.awayTeamId],
    references: [teams.id],
  }),
}));
