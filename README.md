# ESG Citation Extractor

Morningstar research helper: select a methodology from the database, upload a company PDF, and extract **verbatim** TB citations with Gemini.

## Setup (local)

1. Install dependencies:

```bash
npm install
```

2. Copy env and fill values:

```bash
cp .env.example .env
```

Required:

- `DATABASE_URL` — Neon pooled URL (`…-pooler…?sslmode=require`)
- `DIRECT_URL` — Neon unpooled URL (for Prisma migrate)
- `GEMINI_API_KEY`
- optional `GEMINI_MODEL` (default `gemini-3.5-flash`)

3. Migrate + seed:

```bash
npx prisma migrate deploy
npx prisma db seed
```

4. Run:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Vercel

In the project **Settings → Environment Variables**, set at least:

| Name | Value |
| --- | --- |
| `DATABASE_URL` | Neon pooled / `POSTGRES_PRISMA_URL` |
| `DIRECT_URL` | Neon unpooled / `POSTGRES_URL_NON_POOLING` |
| `GEMINI_API_KEY` | your Gemini key |
| `GEMINI_MODEL` | `gemini-3.5-flash` |

Build runs `prisma migrate deploy` automatically.

To seed production (from your laptop, with prod URLs in `.env`):

```bash
npx prisma db seed
```

Then redeploy if needed.

## Usage

1. **Analyze** — pick a methodology (e.g. `S.1.2 Discrimination Policy`), upload a PDF, click Analyze.
2. **Edit prompts** — tweak TB briefs for the run; optionally Save to DB.
3. **Methodologies** — add more indicators.

## Notes

- Citations are extracted verbatim; the model is instructed not to summarize.
- Text-based PDFs only in v1 (no OCR for scanned image PDFs).
- SQLite is not used in production — use Neon Postgres on Vercel.
