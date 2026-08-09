/**
 * Resolve Neon/Vercel esg_* (or local) DB URLs and ensure DATABASE_URL / DIRECT_URL
 * are set for Prisma. Merges into .env without wiping other keys (e.g. GEMINI_API_KEY).
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const envPath = resolve(process.cwd(), ".env");

function loadEnvFile() {
  if (!existsSync(envPath)) return {};
  const map = {};
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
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
    map[key] = value;
    if (process.env[key] === undefined) process.env[key] = value;
  }
  return map;
}

function firstDefined(...values) {
  for (const value of values) {
    const trimmed = value?.trim();
    if (!trimmed || trimmed.startsWith("file:")) continue;
    return trimmed;
  }
  return undefined;
}

function normalize(raw, { pooled }) {
  const url = new URL(raw);
  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    throw new Error(`Expected postgresql:// URL, got ${url.protocol}`);
  }
  url.searchParams.delete("channel_binding");
  if (!url.searchParams.get("sslmode")) url.searchParams.set("sslmode", "require");
  if (!url.searchParams.has("connect_timeout")) {
    url.searchParams.set("connect_timeout", "15");
  }
  const isPooler =
    url.hostname.includes("-pooler") || url.hostname.includes("pooler");
  if (pooled && isPooler) url.searchParams.set("pgbouncer", "true");
  else url.searchParams.delete("pgbouncer");
  return url.toString();
}

const existing = loadEnvFile();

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
    [
      "ERROR: No Postgres DATABASE_URL found.",
      "On Vercel, Neon vars are usually named:",
      "  esg_DATABASE_URL / esg_POSTGRES_PRISMA_URL",
      "  esg_DATABASE_URL_UNPOOLED / esg_POSTGRES_URL_NON_POOLING",
      "Present env keys:",
      Object.keys(process.env)
        .filter((k) => /DATABASE|POSTGRES|NEON|DIRECT/i.test(k))
        .sort()
        .join(", ") || "(none)",
    ].join("\n")
  );
  process.exit(1);
}

const DATABASE_URL = normalize(databaseUrlRaw, { pooled: true });
const DIRECT_URL = normalize(directUrlRaw, { pooled: false });

process.env.DATABASE_URL = DATABASE_URL;
process.env.DIRECT_URL = DIRECT_URL;

const nextMap = {
  ...existing,
  DATABASE_URL,
  DIRECT_URL,
};

const body = Object.entries(nextMap)
  .map(([key, value]) => `${key}="${String(value).replace(/"/g, '\\"')}"`)
  .join("\n");

writeFileSync(envPath, body + "\n", "utf8");

const host = new URL(DATABASE_URL).hostname;
console.log(
  JSON.stringify({
    ok: true,
    provider: "postgresql",
    host,
    pooled: host.includes("pooler"),
    wroteEnv: true,
  })
);
