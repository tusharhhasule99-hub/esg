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

The app already reads Neon’s **`esg_*`** env vars (from the Vercel Neon integration), e.g.:

- `esg_DATABASE_URL` / `esg_POSTGRES_PRISMA_URL` → DB (pooled)
- `esg_DATABASE_URL_UNPOOLED` / `esg_POSTGRES_URL_NON_POOLING` → migrations

Also add (unprefixed is fine):

| Name | Value |
| --- | --- |
| `GEMINI_API_KEY` | your Gemini key |
| `GEMINI_MODEL` | `gemini-3.5-flash` |

Build maps `esg_*` → Prisma and runs `prisma migrate deploy`.

Seed was already run against Neon. To re-seed from your laptop:

```bash
npm run db:seed
```

## Usage

1. **Analyze** — pick a methodology (e.g. `S.1.2 Discrimination Policy`), upload a PDF, click Analyze.
2. **Edit prompts** — tweak TB briefs for the run; optionally Save to DB.
3. **Methodologies** — add more indicators.

## Notes

- Citations are extracted verbatim; the model is instructed not to summarize.
- Text-based PDFs only in v1 (no OCR for scanned image PDFs).
- SQLite is not used in production — use Neon Postgres on Vercel.
