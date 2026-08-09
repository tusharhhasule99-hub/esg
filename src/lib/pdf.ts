import { PDFParse } from "pdf-parse";

export async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  const parser = new PDFParse({ data: buffer });

  try {
    const result = await parser.getText();
    const text = (result.text || "").replace(/\r\n/g, "\n").trim();

    if (!text) {
      throw new Error(
        "No extractable text found in this PDF. Scanned/image-only PDFs need OCR (not supported in v1)."
      );
    }

    return text;
  } finally {
    await parser.destroy().catch(() => undefined);
  }
}

/** Rough char budget that fits comfortably in Gemini context with prompt overhead. */
export const CHUNK_CHAR_LIMIT = 90_000;

export function chunkText(text: string, maxChars = CHUNK_CHAR_LIMIT): string[] {
  if (text.length <= maxChars) {
    return [text];
  }

  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    let end = Math.min(start + maxChars, text.length);

    if (end < text.length) {
      const slice = text.slice(start, end);
      const breakAt = Math.max(
        slice.lastIndexOf("\n\n"),
        slice.lastIndexOf("\n"),
        slice.lastIndexOf(". ")
      );
      if (breakAt > maxChars * 0.5) {
        end = start + breakAt + 1;
      }
    }

    chunks.push(text.slice(start, end).trim());
    start = end;
  }

  return chunks.filter(Boolean);
}
