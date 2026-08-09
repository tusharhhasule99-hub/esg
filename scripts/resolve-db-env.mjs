/**
 * Map Vercel Neon `esg_*` vars onto DATABASE_URL / DIRECT_URL for Prisma CLI.
 * Prints shell exports — used by npm run build / db:migrate.
 */
const databaseUrl =
  process.env.esg_POSTGRES_PRISMA_URL ||
  process.env.esg_DATABASE_URL ||
  process.env.esg_POSTGRES_URL ||
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL ||
  "";

const directUrl =
  process.env.esg_DATABASE_URL_UNPOOLED ||
  process.env.esg_POSTGRES_URL_NON_POOLING ||
  process.env.esg_POSTGRES_NON_POOLING ||
  process.env.DIRECT_URL ||
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.POSTGRES_URL_NON_POOLING ||
  databaseUrl;

if (!databaseUrl) {
  console.error(
    "Missing database URL. On Vercel set esg_DATABASE_URL / esg_POSTGRES_PRISMA_URL."
  );
  process.exit(1);
}

// Escape for shell single quotes
const q = (value) => `'${String(value).replace(/'/g, `'\\''`)}'`;

process.stdout.write(
  `export DATABASE_URL=${q(databaseUrl)}; export DIRECT_URL=${q(directUrl)};`
);
