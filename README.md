# Interview path

A small installable web app for a personal 26-week interview-readiness plan: what to do each session, the exercises, progress and notes synced across devices, and reminders in Google Calendar.

- **Today:** this week's three sessions and anything to catch up on.
- **Schedule:** all weeks by phase, with progress.
- **Library:** every exercise, design prompt, topic, story prompt and session script.
- **Settings:** days and times, Google Calendar, sync, backup.

Content lives in `src/content/items/*.md` (one file per item; the first line is `# Title`). The week-by-week plan is in `src/content/schedule.ts`.

## Run it locally

```bash
npm install
cp .env.example .env.local   # fill in, or leave empty to run without sync and Google Calendar
npm run dev
```

`npm test` runs the unit tests, `npm run build` builds the app into `dist/`.

Setting up sync, Google Calendar and hosting: see [SETUP.md](SETUP.md).
