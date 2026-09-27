# Ink

A playful Chinese-learning app — HSK 1–9 lessons, handwriting practice, daily challenges, multiplayer rooms, card duels and an AI tutor, Mò Mò.

## Features

- **HSK paths** — nine levels of lessons with a placement test and a mistake notebook
- **Writing practice** — stroke-order drills (Hanzi Writer) and handwriting photo scoring
- **Daily challenge** — 60-second speed run with seasons, medals, streak calendar and leaderboard
- **Multiplayer rooms** — 6-digit room codes, lobby → game → results
- **Duel** — card battles against a ranked bot
- **Mò Mò** — AI chat tutor with text-to-speech
- **Reading** — scenarios, short stories and simplified news
- **PWA** — installable, works well on mobile

## Stack

- **Next.js 16** (App Router, React 19) + **Tailwind v4**
- **Supabase** — rooms, handwriting scoring, cross-device sync, TTS cache
- **Anthropic / OpenAI** — Mò Mò chat, Whisper, TTS
- Progress is stored in `localStorage` first; Supabase is optional

## Local development

```bash
npm install
npm run dev
```

The app runs without any keys; handwriting upload, AI chat, AI TTS and sync show a "not configured" message until you add them to `.env.local`:

| Variable | Used for |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client-side Supabase |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | Server-side Supabase |
| `ANTHROPIC_API_KEY` | Mò Mò chat |
| `OPENAI_API_KEY` | Whisper + TTS |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google sign-in |

Database setup: [supabase/SETUP.md](supabase/SETUP.md).

## Docs

- [ARCHITECTURE.md](ARCHITECTURE.md) — every route, data key and system
- [DEPLOY.md](DEPLOY.md) — deploying to Vercel
