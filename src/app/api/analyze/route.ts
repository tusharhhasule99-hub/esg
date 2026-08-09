import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { extractTextFromPdf } from "@/lib/pdf";
import { extractCitationsForTask } from "@/lib/gemini";

export const runtime = "nodejs";
export const maxDuration = 300;

const promptOverrideSchema = z.object({
  id: z.string().min(1),
  title: z.string().optional(),
  objective: z.string().optional(),
  methodologyRef: z.string().optional(),
  keywords: z.string().optional(),
  instructions: z.string().optional(),
  outputFormat: z.string().optional(),
  indicatorLabel: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const methodologyId = String(formData.get("methodologyId") || "");
    const companyName = String(formData.get("companyName") || "").trim();
    const file = formData.get("pdf");
    const overridesRaw = formData.get("promptOverrides");

    if (!methodologyId) {
      return NextResponse.json({ error: "methodologyId is required" }, { status: 400 });
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "PDF file is required" }, { status: 400 });
    }

    if (file.type && file.type !== "application/pdf") {
      return NextResponse.json({ error: "Only PDF files are accepted" }, { status: 400 });
    }

    let overridesById = new Map<
      string,
      z.infer<typeof promptOverrideSchema>
    >();

    if (typeof overridesRaw === "string" && overridesRaw.trim()) {
      const parsed = z.array(promptOverrideSchema).parse(JSON.parse(overridesRaw));
      overridesById = new Map(parsed.map((item) => [item.id, item]));
    }

    const methodology = await prisma.methodology.findUnique({
      where: { id: methodologyId },
      include: {
        taskBlocks: { orderBy: { sortOrder: "asc" } },
      },
    });

    if (!methodology) {
      return NextResponse.json({ error: "Methodology not found" }, { status: 404 });
    }

    if (methodology.taskBlocks.length === 0) {
      return NextResponse.json(
        { error: "Selected methodology has no task blocks" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const documentText = await extractTextFromPdf(buffer);

    const run = await prisma.run.create({
      data: {
        methodologyId: methodology.id,
        companyName,
        pdfFileName: file.name,
        status: "processing",
      },
    });

    const results = [];

    for (const task of methodology.taskBlocks) {
      const override = overridesById.get(task.id);
      const prompt = {
        code: task.code,
        title: override?.title ?? task.title,
        objective: override?.objective ?? task.objective,
        methodologyRef: override?.methodologyRef ?? task.methodologyRef,
        keywords: override?.keywords ?? task.keywords,
        instructions: override?.instructions ?? task.instructions,
        outputFormat: override?.outputFormat ?? task.outputFormat,
        indicatorLabel: override?.indicatorLabel ?? task.indicatorLabel,
      };

      const { citations, rawOutput } = await extractCitationsForTask(
        prompt,
        documentText
      );

      await prisma.citationResult.create({
        data: {
          runId: run.id,
          taskBlockId: task.id,
          taskBlockCode: task.code,
          indicatorLabel: prompt.indicatorLabel,
          rawOutput,
          citations: JSON.stringify(citations),
        },
      });

      results.push({
        taskBlockId: task.id,
        taskBlockCode: task.code,
        title: prompt.title,
        indicatorLabel: prompt.indicatorLabel,
        citations,
        rawOutput,
      });
    }

    await prisma.run.update({
      where: { id: run.id },
      data: { status: "completed" },
    });

    return NextResponse.json({
      runId: run.id,
      companyName,
      pdfFileName: file.name,
      methodology: {
        id: methodology.id,
        code: methodology.code,
        title: methodology.title,
      },
      results,
    });
  } catch (error) {
    console.error("Analyze error:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid promptOverrides", details: error.flatten() },
        { status: 400 }
      );
    }
    const message = error instanceof Error ? error.message : "Analysis failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
