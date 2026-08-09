import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params;

  const methodology = await prisma.methodology.findUnique({
    where: { id },
    include: {
      taskBlocks: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!methodology) {
    return NextResponse.json({ error: "Methodology not found" }, { status: 404 });
  }

  return NextResponse.json(methodology);
}

const updateSchema = z.object({
  taskBlocks: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(1).optional(),
        objective: z.string().min(1).optional(),
        methodologyRef: z.string().optional(),
        keywords: z.string().optional(),
        instructions: z.string().min(1).optional(),
        outputFormat: z.string().min(1).optional(),
        indicatorLabel: z.string().min(1).optional(),
      })
    )
    .min(1),
});

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const body = await request.json();
    const data = updateSchema.parse(body);

    const methodology = await prisma.methodology.findUnique({
      where: { id },
      include: { taskBlocks: true },
    });

    if (!methodology) {
      return NextResponse.json({ error: "Methodology not found" }, { status: 404 });
    }

    const ownedIds = new Set(methodology.taskBlocks.map((tb) => tb.id));
    for (const tb of data.taskBlocks) {
      if (!ownedIds.has(tb.id)) {
        return NextResponse.json(
          { error: `Task block ${tb.id} does not belong to this methodology` },
          { status: 400 }
        );
      }
    }

    await prisma.$transaction(
      data.taskBlocks.map((tb) =>
        prisma.taskBlock.update({
          where: { id: tb.id },
          data: {
            ...(tb.title !== undefined ? { title: tb.title } : {}),
            ...(tb.objective !== undefined ? { objective: tb.objective } : {}),
            ...(tb.methodologyRef !== undefined
              ? { methodologyRef: tb.methodologyRef }
              : {}),
            ...(tb.keywords !== undefined ? { keywords: tb.keywords } : {}),
            ...(tb.instructions !== undefined ? { instructions: tb.instructions } : {}),
            ...(tb.outputFormat !== undefined ? { outputFormat: tb.outputFormat } : {}),
            ...(tb.indicatorLabel !== undefined
              ? { indicatorLabel: tb.indicatorLabel }
              : {}),
          },
        })
      )
    );

    const updated = await prisma.methodology.findUnique({
      where: { id },
      include: {
        taskBlocks: { orderBy: { sortOrder: "asc" } },
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request", details: error.flatten() },
        { status: 400 }
      );
    }
    console.error(error);
    return NextResponse.json({ error: "Failed to update methodology" }, { status: 500 });
  }
}
