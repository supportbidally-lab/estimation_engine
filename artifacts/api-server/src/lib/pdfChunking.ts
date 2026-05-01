import { PDFDocument } from "pdf-lib";

export interface PageChunk {
  b64: string;
  pageCount: number;
  startPage: number;
}

export interface ChunkOptions {
  pagesPerChunk?: number;
  maxChunkBase64Bytes?: number;
  label?: string;
}

const DEFAULT_PAGES_PER_CHUNK = 2;
const DEFAULT_MAX_CHUNK_B64 = 400_000;

export async function splitPdfBase64ToChunks(
  b64Data: string,
  opts: ChunkOptions = {},
): Promise<PageChunk[]> {
  const PAGES_PER_CHUNK = opts.pagesPerChunk ?? DEFAULT_PAGES_PER_CHUNK;
  const MAX_CHUNK_B64 = opts.maxChunkBase64Bytes ?? DEFAULT_MAX_CHUNK_B64;
  const label = opts.label ?? "splitPdf";

  const pdfBytes = Buffer.from(b64Data, "base64");
  const srcDoc = await PDFDocument.load(pdfBytes);
  const totalPages = srcDoc.getPageCount();
  const chunks: PageChunk[] = [];

  for (let start = 0; start < totalPages; start += PAGES_PER_CHUNK) {
    const end = Math.min(start + PAGES_PER_CHUNK, totalPages);
    const indices = Array.from({ length: end - start }, (_, i) => start + i);
    const newDoc = await PDFDocument.create();
    const copied = await newDoc.copyPages(srcDoc, indices);
    for (const page of copied) newDoc.addPage(page);
    const bytes = await newDoc.save();
    const b64 = Buffer.from(bytes).toString("base64");

    if (b64.length > MAX_CHUNK_B64 && end - start > 1) {
      for (let p = start; p < end; p++) {
        const singleDoc = await PDFDocument.create();
        const [singlePage] = await singleDoc.copyPages(srcDoc, [p]);
        singleDoc.addPage(singlePage);
        const singleBytes = await singleDoc.save();
        const singleB64 = Buffer.from(singleBytes).toString("base64");
        if (singleB64.length <= MAX_CHUNK_B64) {
          chunks.push({ b64: singleB64, pageCount: 1, startPage: p });
        } else {
          console.warn(`[${label}] Page ${p + 1} is ${Math.round(singleB64.length / 1024)}KB base64 — too large, skipping`);
        }
      }
    } else if (b64.length > MAX_CHUNK_B64) {
      console.warn(`[${label}] Single page ${start + 1} is ${Math.round(b64.length / 1024)}KB base64 — too large, skipping`);
    } else {
      chunks.push({ b64, pageCount: end - start, startPage: start });
    }
  }
  const kept = chunks.reduce((s, c) => s + c.pageCount, 0);
  console.log(`[${label}] ${totalPages} pages → ${chunks.length} chunks (kept ${kept}, skipped ${totalPages - kept} oversized)`);
  return chunks;
}
