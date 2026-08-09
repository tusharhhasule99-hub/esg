# ESG Citation Extractor

Morningstar research helper: select a methodology from the database, upload a company PDF, and extract **verbatim** TB citations with Gemini.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Copy env and add your Gemini key:

```bash
cp .env.example .env
```

Set `GEMINI_API_KEY` in `.env`.

3. Create DB and seed S.1.2 (TB1–TB3):

```bash
npx prisma migrate dev
npx prisma db seed
```

4. Run the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Usage

1. **Analyze** — pick a methodology (e.g. `S.1.2 Discrimination Policy`), upload a PDF, click Analyze.
2. **Methodologies** — view saved methodologies or add new ones with their TB briefs.

## Notes

- Citations are extracted verbatim; the model is instructed not to summarize.
- Text-based PDFs only in v1 (no OCR for scanned image PDFs).
- Optional: set `GEMINI_MODEL` in `.env` (default `gemini-3.5-flash`). Alternatives for new keys: `gemini-3.1-flash-lite`, `gemini-3.6-flash`. If you see `limit: 0` / 429, enable billing in Google AI Studio.
