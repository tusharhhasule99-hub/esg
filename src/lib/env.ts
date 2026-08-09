/**
 * Resolve env vars for both local (.env) and Vercel Neon integration (esg_* prefix).
 */

function firstDefined(...values: Array<string | undefined>): string | undefined {
  for (const value of values) {
    if (value && value.trim()) return value.trim();
  }
  return undefined;
}

/** Neon + Prisma: drop channel_binding, ensure ssl, mark pooler URLs for pgbouncer. */
export function normalizeDatabaseUrl(raw: string): string {
  const url = new URL(raw);

  url.searchParams.delete("channel_binding");

  if (!url.searchParams.get("sslmode")) {
    url.searchParams.set("sslmode", "require");
  }

  const host = url.hostname;
  const isPooler = host.includes("-pooler") || host.includes("pooler");
  if (isPooler && !url.searchParams.has("pgbouncer")) {
    url.searchParams.set("pgbouncer", "true");
  }

  if (!url.searchParams.has("connect_timeout")) {
    url.searchParams.set("connect_timeout", "15");
  }

  return url.toString();
}

export function getDatabaseUrl(): string {
  const url = firstDefined(
    process.env.esg_POSTGRES_PRISMA_URL,
    process.env.esg_DATABASE_URL,
    process.env.esg_POSTGRES_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL
  );

  if (!url) {
    throw new Error(
      "Database URL missing. Expected esg_DATABASE_URL / esg_POSTGRES_PRISMA_URL on Vercel."
    );
  }

  return normalizeDatabaseUrl(url);
}

export function getDirectDatabaseUrl(): string {
  const url = firstDefined(
    process.env.esg_DATABASE_URL_UNPOOLED,
    process.env.esg_POSTGRES_URL_NON_POOLING,
    process.env.esg_POSTGRES_NON_POOLING,
    process.env.DATABASE_URL_UNPOOLED,
    process.env.POSTGRES_URL_NON_POOLING,
    process.env.DIRECT_URL,
    // fall back to pooled only if nothing else exists
    process.env.esg_POSTGRES_PRISMA_URL,
    process.env.esg_DATABASE_URL,
    process.env.DATABASE_URL
  );

  if (!url) {
    throw new Error(
      "Direct database URL missing. Expected esg_DATABASE_URL_UNPOOLED on Vercel."
    );
  }

  // Direct/unpooled should NOT use pgbouncer=true
  const normalized = new URL(normalizeDatabaseUrl(url));
  normalized.searchParams.delete("pgbouncer");
  return normalized.toString();
}

/** Ensure Prisma schema env() names exist before Client / migrate. */
export function ensurePrismaEnv(): void {
  process.env.DATABASE_URL = getDatabaseUrl();
  process.env.DIRECT_URL = getDirectDatabaseUrl();
}

export function getGeminiApiKey(): string {
  const key = firstDefined(
    process.env.esg_GEMINI_API_KEY,
    process.env.GEMINI_API_KEY
  );

  if (!key) {
    throw new Error(
      "Gemini API key missing. Set GEMINI_API_KEY (or esg_GEMINI_API_KEY) in env."
    );
  }

  return key;
}

export function getGeminiModel(): string {
  return (
    firstDefined(process.env.esg_GEMINI_MODEL, process.env.GEMINI_MODEL) ||
    "gemini-3.5-flash"
  );
}
