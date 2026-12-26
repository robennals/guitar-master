# Guitar Master

Teaches guitar from the very basics to understanding songs well enough to
improvise over them, write in their style, and work them out by ear. See the
[design](docs/superpowers/specs/2026-12-20-guitar-master-design.md).

Every lesson can also be printed (or saved as a PDF from the browser's Print
dialog) with a page for each exercise. See
[printouts](docs/content-guide.md#printouts).

The [chord book](docs/chord-book.md) looks up any chord: every way to play it,
and the chords — including simpler ones — that can stand in for it.

The [chord progressions](docs/chord-progressions.md) pages list common
progressions by musical style, with the songs that use them, how they feel, and
which others go with them.

Tab plays on a choice of recorded [guitar sounds](docs/guitar-sounds.md).

When sound stops working on someone's device, [audio faults](docs/audio-faults.md) says
what's recorded and how to look it up.

## Running locally

1. **Install:** `pnpm install` (also copies alphaTab's music font into `public/alphatab`).
2. **Database:** with Postgres running locally, `createdb guitar_master`.
3. **Settings:** `cp .env.example .env.local` and set `BETTER_AUTH_SECRET` (`openssl rand -base64 32`).
4. **Tables:** `pnpm db:migrate`.
5. **Run:** `pnpm dev`, then open http://localhost:3000.

**Signing in locally:** leave `RESEND_API_KEY` empty and the 6-digit PIN is
printed in the terminal running `pnpm dev`.

## Writing lessons

Lessons and songs are MDX files under `content/`. Songs that nobody owns have
their full tab on the page; the rest link to one. See
[docs/content-guide.md](docs/content-guide.md).

## Tests

- `pnpm test` — unit tests and content validation (every lesson's links and tab snippets).
- `pnpm e2e` — browser smoke test (needs the local database).

## Deploying (Vercel + Neon + Resend)

1. **Database:** create a Neon project and copy its connection string (pooled is fine).
2. **Tables:** from your machine, `DATABASE_URL='<neon url>' pnpm db:migrate`. Re-run after any change in `drizzle/`.
3. **Email:** in Resend, verify a sending domain and create an API key.
4. **Vercel:** import the repo, then set these environment variables for Production:
   - `DATABASE_URL` — the Neon connection string
   - `BETTER_AUTH_SECRET` — `openssl rand -base64 32`
   - `BETTER_AUTH_URL` — the site's public URL, e.g. `https://guitar-master.vercel.app`
   - `RESEND_API_KEY` — the Resend key
   - `EMAIL_FROM` — e.g. `Guitar Master <pin@your-verified-domain>`
5. **Deploy.** Sign-in PINs are now emailed. Without a Resend key they'd only
   appear in the function logs, so always set it in production.
