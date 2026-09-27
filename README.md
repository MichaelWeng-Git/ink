# Ink

> A playful Chinese-learning app — HSK 1–9 lessons, stroke-order and handwriting practice, daily challenges, multiplayer rooms, card duels, and an ink-dot AI companion called Mò Mò.

---

## What makes it different

Ink is **local-first and works with zero keys.** Every system — progress,
placement, duels, the shop scenarios, Mò Mò's chat history — keeps its state
in its own `localStorage` key on the device. Supabase and the AI providers
are optional layers on top: without them, handwriting upload, AI chat, AI
TTS and sync show a "not configured" message and everything else still runs.

And the AI is **sized to the learner, not the other way round.** The HSK
level you unlock through the placement test is passed to the model calls,
so Mò Mò's replies, the daily pulse sentence, the news snippets and diary
corrections stay inside vocabulary you can actually read. Mò Mò is written
as a friend, not a grader — diary replies flag at most three real errors and
never hand out praise.

## Features

| Feature | Description |
|---------|-------------|
| HSK paths | Nine levels; HSK 5–9 decks are auto-split into 10-word lesson packs |
| Placement test | 10 questions (meaning, pinyin, listening) with 3 hearts; unlocks a level |
| Spaced repetition | SM-2 scheduling plus a mistake notebook that graduates a word after 2 recoveries |
| Writing | Stroke-order drills with Hanzi Writer; handwriting photos scored by Claude vision |
| Daily challenge | 60-second speed run on a weekly rotation, with medals and 30-day seasons |
| Mandarin Power | Single 0–3200 score, benchmarked against your HSK cohort and a chosen region's exam target |
| Multiplayer rooms | 6-digit room codes, lobby → game → podium, polled every 1.5 s |
| Duel | Seven-round card battles against a ranked bot, Bronze III to Ink |
| Mò Mò | AI chat tutor with voice input, TTS playback, moods and long-term memories |
| Diary | Write a short entry in Chinese; Mò Mò replies, corrects and picks one word to learn |
| Lens | Photograph an object for its Chinese word, or a Chinese sign or menu for a translation |
| Reading & games | Scenarios, stories, daily news, shop role-play, and mini-games (idiom fill, word dragon, tone sleuth, Ink Rumble) |
| PWA | Installable, with a conservative service worker that never caches HTML or `/api/*` |

## How progress flows

Everything writes locally first; the cloud is a merge target, not the source
of truth.

```
write     lib/<system>.ts  →  localStorage["ink.*" | "mandarin.*"]
notify    window event (mandarin:progress, ink:placement, ink:duel …)
          → hooks and components re-read in place
sync      signed-in only: debounce → push bundle → Supabase user_progress (JSONB)
sign-in   pull remote → merge per section → write back
            progress    newer timestamp wins per word, activity max-merged
            duel        whichever side played most recently
            placement   max unlocked level — you never lose a level
            onboarding  non-empty display name, else newest
AI        /api/* routes, rate-limited per IP, keys stay server-side
```

## Tech stack

- **Framework:** Next.js 16.2 (App Router), React 19.2, TypeScript 5
- **Styling:** Tailwind 4, class-variance-authority, lucide-react, cmdk (⌘K palette)
- **Writing:** hanzi-writer 3.7 for stroke order and tracing
- **Data & auth:** Supabase — Google (ID token) and email OTP sign-in, synced progress, rooms, handwriting submissions, TTS cache
- **AI:** Anthropic (Mò Mò, diary, news, daily pulse, handwriting scoring); OpenAI (Whisper transcription, `gpt-4o-mini-tts`, Lens vision)
- **Tooling:** Playwright scripts for screenshots and click checks

## Local development

```bash
npm install
npm run dev        # localhost:3000
```

```bash
npm run build      # production build
npm run start      # serve the build
npx tsc --noEmit   # types
```

**This is not the Next.js you may know.** Next 16 changed APIs and
conventions — read `node_modules/next/dist/docs/` before changing routing or
config (see [AGENTS.md](AGENTS.md)). `next.config.ts` currently sets
`typescript.ignoreBuildErrors`, so `npm run build` will not catch type errors.

Supabase features need the SQL run first: `supabase/schema.sql`,
`supabase/multiplayer.sql`, `supabase/diary.sql`, `supabase/momo_diary.sql`,
and `scripts/momo-facts-table.sql` for Mò Mò's memories. If hosting a room
fails, `GET /api/rooms/diag` reports exactly which table or key is missing.

### Environment variables

All optional. Put them in `.env.local`.

| Variable | Source |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project settings |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase project settings |
| `SUPABASE_URL` | Supabase project settings (server-side) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase project settings (server-only) |
| `SUPABASE_ANON_KEY` | optional server fallback used by the rooms diagnostic |
| `ANTHROPIC_API_KEY` | console.anthropic.com (server-only) |
| `OPENAI_API_KEY` | platform.openai.com (server-only) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google Cloud Console, for Google sign-in |

## Project layout

```
app/          routes (App Router) + app/api/* server routes
components/   UI — lessons, games, Mò Mò, today feed, ui/ primitives
lib/          all state and game logic, one module per system
public/       icons, logos, calligraphy font, card-pack art, service worker
supabase/     SQL schemas + setup guide
scripts/      Playwright snapshot/click checks, one-off SQL and codemods
screenshots/  desktop + mobile captures
```

`lib/` is where the real work lives: `progress.ts` (SM-2 and the mistake
notebook), `hsk-courses.ts` (merges curriculum and decks into nine courses),
`sync.ts` (local ⇄ Supabase merge), `mandarin-score.ts`, `seasons.ts`,
`daily-challenge.ts` and `challenge-game.ts`, the `duel-*.ts` family, and
`rate-limit.ts` (the cost fuse on the paid AI routes).

## Privacy

Without signing in, progress, Lens history and Mò Mò chat never leave the
device. Signing in stores your email, synced progress, and a short list of
memories Mò Mò extracts, which you can clear. AI requests go through the
server with only the content the feature needs — a sentence, a photo, a
voice clip — never your email. There are no ad identifiers or third-party
analytics, and Settings can export everything as JSON or delete the account.
The in-app privacy page lists all of it.

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) — every route, storage key, event and system (in Chinese)
- [AGENTS.md](AGENTS.md) — rules for working on this Next.js version
- [DEPLOY.md](DEPLOY.md) — deploying to Vercel, and what works without keys
- [supabase/SETUP.md](supabase/SETUP.md) — database setup and how handwriting scoring works
