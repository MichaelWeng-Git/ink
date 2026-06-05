# Deploying Ink

Production build passes. Three options to put this online.

## Option A — Vercel (recommended, ~2 min)

Best fit for Next.js. Free tier covers ~100K page-loads/month.

```bash
npm install -g vercel
cd /Users/michael/chinese-learn
vercel
```

Vercel will:
1. Open browser for auth (one time)
2. Ask "Set up and deploy" — Y
3. Pick scope (your account)
4. Project name (e.g. "ink")
5. Deploy

You'll get a URL like `ink-xyz.vercel.app` in ~30 seconds. Share that.

To set environment variables (only needed if you've configured Supabase / OpenAI / Anthropic):

```bash
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY
vercel env add SUPABASE_URL
vercel env add SUPABASE_SERVICE_ROLE_KEY
vercel env add ANTHROPIC_API_KEY
vercel env add OPENAI_API_KEY
vercel deploy --prod
```

If you skip env vars, the site works for everything except handwriting upload, AI chat, AI TTS, and cross-device sync — those features show graceful "not configured" messages.

## Option B — Cloudflare Pages

```bash
npm install -g wrangler
cd /Users/michael/chinese-learn
npm run build
wrangler pages deploy .next/standalone
```

(Less smooth than Vercel for Next.js App Router. Use Vercel unless you have a reason.)

## Option C — Quick share via tunnel (temporary)

If you want to let someone test the local dev server right now without deploying:

```bash
# In one terminal — keep dev server running
npm run dev

# In another — install + run cloudflared
brew install cloudflared
cloudflared tunnel --url http://localhost:3000
```

Cloudflared prints a one-time URL (e.g. `https://random-words.trycloudflare.com`) that anyone can hit for as long as the tunnel is open. Stop with Ctrl-C.

## Custom domain

Once deployed on Vercel:
- Buy a domain (e.g. `ink.run` or `getink.com`)
- In Vercel project → Settings → Domains → add your domain
- Vercel guides you through DNS

## Recommended path right now

```bash
vercel    # answer prompts
```

Share the resulting URL. Done.

---

## What works without any env vars

After deploy with no API keys:

✅ Marketing page, onboarding, today, practice session
✅ All curriculum lessons (29 lessons)
✅ HSK 1-4 decks
✅ Reading + scenarios + comprehension drills
✅ Pinyin tone training
✅ Stroke order + tracing
✅ Lesson quizzes
✅ Local progress (per device)
✅ Theme switcher, font switcher, dark mode
✅ Command palette (⌘K)

❌ AI chat (needs Anthropic key user-side)
❌ Voice TTS (needs OpenAI key server-side, falls back to browser TTS)
❌ Handwriting upload (needs Supabase + Anthropic)
❌ Cross-device sign-in (needs Supabase)

So: **the core 90% works free, no setup**. Optional power features need keys.
