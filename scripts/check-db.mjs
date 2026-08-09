import { PrismaClient } from "@prisma/client";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

function loadEnvFile() {
  const envPath = resolve(process.cwd(), ".env");
  if (!existsSync(envPath)) return;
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
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

function firstDefined(...values) {
  for (const value of values) {
    const trimmed = value?.trim();
    if (!trimmed || trimmed.startsWith("file:")) continue;
    return trimmed;
  }
  return undefined;
}

function normalize(raw) {
  const url = new URL(raw);
  url.searchParams.delete("channel_binding");
  if (!url.searchParams.get("sslmode")) url.searchParams.set("sslmode", "require");
  if (url.hostname.includes("-pooler")) url.searchParams.set("pgbouncer", "true");
  if (!url.searchParams.has("connect_timeout")) {
    url.searchParams.set("connect_timeout", "15");
  }
  return url.toString();
}

loadEnvFile();

const raw = firstDefined(
  process.env.esg_POSTGRES_PRISMA_URL,
  process.env.esg_DATABASE_URL,
  process.env.DATABASE_URL
);

if (!raw) {
  console.error("No DATABASE_URL");
  process.exit(1);
}

const url = normalize(raw);
process.env.esg_DATABASE_URL = url;
process.env.esg_DATABASE_URL_UNPOOLED =
  process.env.esg_DATABASE_URL_UNPOOLED ||
  process.env.DIRECT_URL ||
  url;
process.env.DATABASE_URL = url;

const prisma = new PrismaClient({
  datasources: { db: { url } },
});

try {
  const rows = await prisma.methodology.findMany({
    include: { _count: { select: { taskBlocks: true } } },
  });
  console.log(
    JSON.stringify(
      rows.map((r) => ({ code: r.code, title: r.title, tbs: r._count.taskBlocks })),
      null,
      2
    )
  );
} catch (error) {
  console.error("DB check failed:", error);
  process.exit(1);
} finally {
  await prisma.$disconnect();
}
