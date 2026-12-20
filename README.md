# Guitar Master

Teaches guitar from the very basics to understanding songs well enough to
improvise over them, write in their style, and work them out by ear. See the
[design](docs/superpowers/specs/2026-12-20-guitar-master-design.md).

## Running locally

1. **Install:** `pnpm install` (also copies alphaTab's font and soundfont into `public/alphatab`).
2. **Database:** with Postgres running locally, `createdb guitar_master`.
3. **Settings:** `cp .env.example .env.local` and set `BETTER_AUTH_SECRET` (`openssl rand -base64 32`).
4. **Tables:** `pnpm db:migrate`.
5. **Run:** `pnpm dev`, then open http://localhost:3000.

**Signing in locally:** leave `RESEND_API_KEY` empty and the 6-digit PIN is
printed in the terminal running `pnpm dev`.

## Writing lessons

Lessons and songs are MDX files under `content/`. See
[docs/content-guide.md](docs/content-guide.md).

## Tests

- `pnpm test` — unit tests and content validation (every lesson's links and tab snippets).
- `pnpm e2e` — browser smoke test (needs the local database).
