import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  try {
    const methodologies = await prisma.methodology.findMany({
      orderBy: { code: "asc" },
      include: {
        _count: { select: { taskBlocks: true } },
      },
    });

    return NextResponse.json(
      methodologies.map((m) => ({
        id: m.id,
        code: m.code,
        title: m.title,
        description: m.description,
        taskBlockCount: m._count.taskBlocks,
      }))
    );
  } catch (error) {
    console.error("GET /api/methodologies failed:", error);
    const message =
      error instanceof Error ? error.message : "Failed to load methodologies";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

const createSchema = z.object({
  code: z.string().min(1).max(50),
  title: z.string().min(1).max(200),
  description: z.string().optional().default(""),
  taskBlocks: z
    .array(
      z.object({
        code: z.string().min(1).max(20),
        title: z.string().min(1).max(300),
        objective: z.string().min(1),
        methodologyRef: z.string().optional().default(""),
        keywords: z.string().optional().default(""),
        instructions: z.string().min(1),
        outputFormat: z.string().min(1),
        indicatorLabel: z.string().min(1).max(100),
        sortOrder: z.number().int().optional(),
      })
    )
    .min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = createSchema.parse(body);

    const existing = await prisma.methodology.findUnique({
      where: { code: data.code },
    });
    if (existing) {
      return NextResponse.json(
        { error: `Methodology code "${data.code}" already exists.` },
        { status: 409 }
      );
    }

    const methodology = await prisma.methodology.create({
      data: {
        code: data.code,
        title: data.title,
        description: data.description || "",
        taskBlocks: {
          create: data.taskBlocks.map((tb, index) => ({
            code: tb.code,
            title: tb.title,
            objective: tb.objective,
            methodologyRef: tb.methodologyRef || "",
            keywords: tb.keywords || "",
            instructions: tb.instructions,
            outputFormat: tb.outputFormat,
            indicatorLabel: tb.indicatorLabel,
            sortOrder: tb.sortOrder ?? index + 1,
          })),
        },
      },
      include: {
        taskBlocks: { orderBy: { sortOrder: "asc" } },
      },
    });

    return NextResponse.json(methodology, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request", details: error.flatten() },
        { status: 400 }
      );
    }
    console.error(error);
    return NextResponse.json({ error: "Failed to create methodology" }, { status: 500 });
  }
}
