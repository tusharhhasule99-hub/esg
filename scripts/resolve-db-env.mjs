/**
 * Ensure esg_DATABASE_URL / esg_DATABASE_URL_UNPOOLED exist for Prisma CLI,
 * mapping from unprefixed local names when needed. Loads `.env` if present.
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

function loadEnvFile() {
  const envPath = resolve(process.cwd(), ".env");
  if (!existsSync(envPath)) return;

  const text = readFileSync(envPath, "utf8");
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

loadEnvFile();

function firstDefined(...values) {
  for (const value of values) {
    const trimmed = value?.trim();
    if (!trimmed || trimmed.startsWith("file:")) continue;
    return trimmed;
  }
  return undefined;
}

function normalizeDatabaseUrl(raw, { pooled = false } = {}) {
  const url = new URL(raw);
  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    console.error(`Expected postgresql URL, got ${url.protocol}`);
    process.exit(1);
  }
  url.searchParams.delete("channel_binding");
  if (!url.searchParams.get("sslmode")) {
    url.searchParams.set("sslmode", "require");
  }
  if (!url.searchParams.has("connect_timeout")) {
    url.searchParams.set("connect_timeout", "15");
  }

  const host = url.hostname;
  const isPooler = host.includes("-pooler") || host.includes("pooler");
  if (pooled && isPooler) {
    url.searchParams.set("pgbouncer", "true");
  } else {
    url.searchParams.delete("pgbouncer");
  }

  return url.toString();
}

const databaseUrlRaw = firstDefined(
  process.env.esg_POSTGRES_PRISMA_URL,
  process.env.esg_DATABASE_URL,
  process.env.esg_POSTGRES_URL,
  process.env.POSTGRES_PRISMA_URL,
  process.env.DATABASE_URL,
  process.env.POSTGRES_URL
);

const directUrlRaw = firstDefined(
  process.env.esg_DATABASE_URL_UNPOOLED,
  process.env.esg_POSTGRES_URL_NON_POOLING,
  process.env.esg_POSTGRES_NON_POOLING,
  process.env.DATABASE_URL_UNPOOLED,
  process.env.POSTGRES_URL_NON_POOLING,
  process.env.DIRECT_URL,
  databaseUrlRaw
);

if (!databaseUrlRaw) {
  console.error(
    "Missing database URL. On Vercel set esg_DATABASE_URL / esg_POSTGRES_PRISMA_URL."
  );
  process.exit(1);
}

const databaseUrl = normalizeDatabaseUrl(databaseUrlRaw, { pooled: true });
const directUrl = normalizeDatabaseUrl(directUrlRaw, { pooled: false });

const q = (value) => `'${String(value).replace(/'/g, `'\\''`)}'`;

// Prisma schema now reads esg_* names; also export classic names for tooling.
process.stdout.write(
  [
    `export esg_DATABASE_URL=${q(databaseUrl)}`,
    `export esg_POSTGRES_PRISMA_URL=${q(databaseUrl)}`,
    `export esg_DATABASE_URL_UNPOOLED=${q(directUrl)}`,
    `export DATABASE_URL=${q(databaseUrl)}`,
    `export DIRECT_URL=${q(directUrl)}`,
  ].join("; ") + ";"
);
