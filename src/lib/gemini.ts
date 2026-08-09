import { GoogleGenerativeAI } from "@google/generative-ai";
import { z } from "zod";
import { CHUNK_CHAR_LIMIT, chunkText } from "./pdf";

export const citationsSchema = z.object({
  citations: z.array(z.string()),
});

export type TaskBlockPromptInput = {
  code: string;
  title: string;
  objective: string;
  methodologyRef: string;
  keywords: string;
  instructions: string;
  outputFormat: string;
  indicatorLabel: string;
};

function getModel() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set. Add it to your .env file.");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({
    model: process.env.GEMINI_MODEL || "gemini-3.5-flash",
    generationConfig: {
      temperature: 0.1,
      responseMimeType: "application/json",
    },
  });
}

function buildPrompt(task: TaskBlockPromptInput, documentText: string, chunkNote: string) {
  return `You are an ESG research analyst extracting VERBATIM citations from a company document.

HARD RULES:
1. Extract ONLY exact sentences or paragraphs copied character-for-character from the document.
2. Do NOT summarize, paraphrase, rewrite, merge, or invent text.
3. If the same commitment appears in multiple places with different wording, include each as a separate citation.
4. If identical text appears twice, include it only once.
5. If no matching text exists, return {"citations": []}.
6. Return ONLY valid JSON matching this schema: {"citations": string[]}

${chunkNote}

TASK BLOCK: ${task.code} — ${task.title}
INDICATOR LABEL: ${task.indicatorLabel}

OBJECTIVE:
${task.objective}

METHODOLOGY REFERENCE:
${task.methodologyRef}

POSSIBLE KEYWORDS:
${task.keywords}

INSTRUCTIONS:
${task.instructions}

EXPECTED OUTPUT STYLE (for human display; you must still return JSON citations only):
${task.outputFormat}

COMPANY DOCUMENT TEXT:
---
${documentText}
---

Respond with JSON only: {"citations": ["exact quote 1", "exact quote 2"]}`;
}

function parseCitations(raw: string): string[] {
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    const parsed = JSON.parse(cleaned);
    const result = citationsSchema.safeParse(parsed);
    if (result.success) {
      return result.data.citations
        .map((c) => c.trim())
        .filter((c) => c.length > 0);
    }
  } catch {
    // fall through
  }

  return [];
}

function dedupeCitations(citations: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];

  for (const citation of citations) {
    const key = citation.replace(/\s+/g, " ").trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(citation.trim());
  }

  return out;
}

export function formatCitationOutput(indicatorLabel: string, citations: string[]): string {
  if (citations.length === 0) {
    return `Indicator: ${indicatorLabel}\nNo matching citations found.`;
  }

  const lines = [`Indicator: ${indicatorLabel}`];
  citations.forEach((citation, index) => {
    lines.push(`Citation ${index + 1}:`);
    lines.push(`"${citation}"`);
  });
  return lines.join("\n");
}

async function extractFromChunk(
  task: TaskBlockPromptInput,
  documentText: string,
  chunkIndex: number,
  totalChunks: number
): Promise<string[]> {
  const model = getModel();
  const chunkNote =
    totalChunks > 1
      ? `NOTE: This is document chunk ${chunkIndex + 1} of ${totalChunks}. Extract matching citations from this chunk only.`
      : "NOTE: This is the full document text.";

  const prompt = buildPrompt(task, documentText, chunkNote);
  const result = await model.generateContent(prompt);
  const text = result.response.text();
  return parseCitations(text);
}

export async function extractCitationsForTask(
  task: TaskBlockPromptInput,
  fullDocumentText: string
): Promise<{ citations: string[]; rawOutput: string }> {
  const chunks =
    fullDocumentText.length > CHUNK_CHAR_LIMIT
      ? chunkText(fullDocumentText)
      : [fullDocumentText];

  const all: string[] = [];

  for (let i = 0; i < chunks.length; i++) {
    const found = await extractFromChunk(task, chunks[i], i, chunks.length);
    all.push(...found);
  }

  const citations = dedupeCitations(all);
  const rawOutput = formatCitationOutput(task.indicatorLabel, citations);
  return { citations, rawOutput };
}
