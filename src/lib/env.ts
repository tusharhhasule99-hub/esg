/**
 * Resolve env vars for both local (.env) and Vercel Neon integration (esg_* prefix).
 */
export function getDatabaseUrl(): string {
  const url =
    process.env.esg_POSTGRES_PRISMA_URL ||
    process.env.esg_DATABASE_URL ||
    process.env.esg_POSTGRES_URL ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL;

  if (!url) {
    throw new Error(
      "Database URL missing. Set esg_DATABASE_URL (Vercel) or DATABASE_URL (local)."
    );
  }

  return url;
}

export function getDirectDatabaseUrl(): string {
  const url =
    process.env.esg_DATABASE_URL_UNPOOLED ||
    process.env.esg_POSTGRES_URL_NON_POOLING ||
    process.env.esg_POSTGRES_NON_POOLING ||
    process.env.DIRECT_URL ||
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.POSTGRES_URL_NON_POOLING ||
    getDatabaseUrl();

  return url;
}

export function getGeminiApiKey(): string {
  const key =
    process.env.esg_GEMINI_API_KEY ||
    process.env.GEMINI_API_KEY;

  if (!key) {
    throw new Error(
      "Gemini API key missing. Set GEMINI_API_KEY (or esg_GEMINI_API_KEY) in env."
    );
  }

  return key;
}

export function getGeminiModel(): string {
  return (
    process.env.esg_GEMINI_MODEL ||
    process.env.GEMINI_MODEL ||
    "gemini-3.5-flash"
  );
}
