import { NextResponse } from "next/server";
import { getDatabaseUrl } from "@/lib/env";

export const runtime = "nodejs";

export async function GET() {
  try {
    const url = getDatabaseUrl();
    const parsed = new URL(url);
    return NextResponse.json({
      ok: true,
      provider: "postgresql",
      protocol: parsed.protocol,
      host: parsed.hostname,
      hasEsgDatabaseUrl: Boolean(process.env.esg_DATABASE_URL),
      hasEsgPrismaUrl: Boolean(process.env.esg_POSTGRES_PRISMA_URL),
      hasDatabaseUrl: Boolean(process.env.DATABASE_URL),
      databaseUrlLooksLikeSqlite:
        (process.env.DATABASE_URL || "").startsWith("file:") ||
        (process.env.esg_DATABASE_URL || "").startsWith("file:"),
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "health failed",
        envKeys: Object.keys(process.env)
          .filter((k) => /DATABASE|POSTGRES|NEON|DIRECT|GEMINI/i.test(k))
          .sort(),
      },
      { status: 500 }
    );
  }
}
