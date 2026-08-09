/**
 * Resolve env vars for both local (.env) and Vercel Neon integration (esg_* prefix).
 */

function firstDefined(...values: Array<string | undefined>): string | undefined {
  for (const value of values) {
    const trimmed = value?.trim();
    if (!trimmed) continue;
    // Never use leftover SQLite URLs on Vercel
    if (trimmed.startsWith("file:")) continue;
    return trimmed;
  }
  return undefined;
}

/** Neon + Prisma: drop channel_binding, ensure ssl, mark pooler URLs for pgbouncer. */
export function normalizeDatabaseUrl(raw: string): string {
  if (raw.startsWith("file:")) {
    throw new Error(
      "SQLite file: URLs are not supported on Vercel. Use Neon postgres (esg_DATABASE_URL)."
    );
  }

  const url = new URL(raw);

  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    throw new Error(
      `Expected a postgresql:// database URL, got protocol "${url.protocol}".`
    );
  }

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
    process.env.esg_POSTGRES_PRISMA_URL,
    process.env.esg_DATABASE_URL,
    process.env.DATABASE_URL
  );

  if (!url) {
    throw new Error(
      "Direct database URL missing. Expected esg_DATABASE_URL_UNPOOLED on Vercel."
    );
  }

  const normalized = new URL(normalizeDatabaseUrl(url));
  normalized.searchParams.delete("pgbouncer");
  return normalized.toString();
}

/** Ensure Prisma schema env() names exist before Client / migrate. */
export function ensurePrismaEnv(): void {
  const databaseUrl = getDatabaseUrl();
  const directUrl = getDirectDatabaseUrl();

  process.env.DATABASE_URL = databaseUrl;
  process.env.DIRECT_URL = directUrl;
  // Mirror onto Vercel-prefixed names so either schema form works
  process.env.esg_DATABASE_URL = process.env.esg_DATABASE_URL || databaseUrl;
  process.env.esg_POSTGRES_PRISMA_URL =
    process.env.esg_POSTGRES_PRISMA_URL || databaseUrl;
  process.env.esg_DATABASE_URL_UNPOOLED =
    process.env.esg_DATABASE_URL_UNPOOLED || directUrl;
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
