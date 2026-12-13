# ATLAS LEAGUE — Football Tournament Management System

ATLAS LEAGUE is a full-stack eFootball / FIFA tournament management platform designed with a Moroccan Zellige and dark-navy/gold championship aesthetic. It features a complete public competition portal, live standings calculation, Circle Method round-robin fixture generation, Recharts analytics, multilingual support (English, French, Arabic RTL), Progressive Web App offline support, and an automated HTML-to-image poster studio.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router DOM, Axios, Motion, Lucide React, Recharts, `html-to-image`, `vite-plugin-pwa`
- **Backend**: Node.js, Express REST API, `node:sqlite` relational database with transactions and foreign keys, HMAC-SHA256 Bearer authentication, `scrypt` password hashing, rate limiting, and audit logging

## System Requirements

- Node.js `>= 22.14`
- npm `>= 10`

## Installation & Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables (copy `.env.example` to `.env` if setting custom credentials):
   ```bash
   cp .env.example .env
   ```
   - `ADMIN_EMAIL`: Optional initial administrator email.
   - `ADMIN_PASSWORD`: Optional initial administrator password. Leave empty to use the first-run inline setup flow at `/admin/login`.
   - `SESSION_SECRET`: Optional HMAC signing secret (falls back to a random per-process key).

3. Start development server (Express API + Vite frontend on port 3000):
   ```bash
   npm run dev
   ```

4. Run automated backend & scheduling tests:
   ```bash
   npm test
   ```

5. Type-check and build for production:
   ```bash
   npm run lint
   npm run build
   npm start
   ```

## Database & Seeding

The SQLite relational database (`data/atlas_league.db`) initializes automatically on server startup with 9 tables (`users`, `tournaments`, `teams`, `matchdays`, `matches`, `point_adjustments`, `announcements`, `audit_logs`, `settings`) and seeds the 16 provisional ATLAS LEAGUE clubs, December 12, 2026 Matchday 1 results, and all 120 unique round-robin matches across 15 matchdays.

To back up the database, copy `data/atlas_league.db` while the server is idle or via SQLite's `.backup` command.
