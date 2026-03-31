import { Router, type IRouter } from "express";
import Anthropic from "@anthropic-ai/sdk";
import { PDFDocument } from "pdf-lib";
import { fallbackScope } from "../../lib/estimate";
import crypto from "crypto";

const router: IRouter = Router();

const MAX_BATCH_BYTES = 3_800_000;

const activeJobs = new Map<string, {
  status: string;
  progress: number;
  message: string;
  result?: any;
  error?: string;
  startedAt: number;
}>();

setInterval(() => {
  const now = Date.now();
  for (const [id, job] of activeJobs) {
    if (now - job.startedAt > 600_000) activeJobs.delete(id);
  }
}, 60_000);

const SYSTEM_PROMPT = `You are a senior millwork estimator at A2Z Millwork Design LLC (AWI Gold Partner).
Analyze uploaded architectural PDF drawings. Extract ALL millwork scope as:
Level → Room/Area → Millwork Item

For each item: item name (specific), category (casework|millwork|trim|countertop|doors|specialty), unit (LF|SF|EA|LS), qty, baseHours (realistic drafting hours at Standard AWI Custom grade), drawingRefs, notes.

Also produce: RFIs for missing/ambiguous info (id RFI-001 format, subject, description, drawingRef, priority High|Medium|Low, discipline Millwork|Arch|MEP|GC), risk analysis (id RISK-001 format, title, description, severity Critical|High|Medium|Low, category Coordination|Material|Schedule|Code|MEP|Constructability, mitigation), and projectReport (executiveSummary, complexityRating Low|Medium|High|Very High, complexityFactors, drawingCoverage map, recommendations).

RESPOND WITH VALID JSON ONLY:
{"projectType":"","buildingLevels":0,"drawingTypesFound":[],"detailingLevel":"Standard","detailingReason":"","totalItems":0,"totalBaseHours":0,"scopeSummary":{"casework":{"count":0,"hours":0},"millwork":{"count":0,"hours":0},"trim":{"count":0,"hours":0},"countertop":{"count":0,"hours":0},"doors":{"count":0,"hours":0},"specialty":{"count":0,"hours":0}},"projectCrux":"","keyRisks":[],"rfis":[],"riskAnalysis":[],"projectReport":{"executiveSummary":"","complexityRating":"","complexityFactors":[],"drawingCoverage":{},"recommendations":[]},"levels":[{"level":"","rooms":[{"room":"","roomType":"","items":[{"item":"","category":"","unit":"","qty":0,"baseHours":0,"drawingRefs":[],"notes":""}]}]}]}`;


interface PageChunk {
  b64: string;
  pageCount: number;
}

async function splitPdfToChunks(b64Data: string): Promise<PageChunk[]> {
  const pdfBytes = Buffer.from(b64Data, "base64");
  const srcDoc = await PDFDocument.load(pdfBytes);
  const totalPages = srcDoc.getPageCount();
  const chunks: PageChunk[] = [];
  const PAGES_PER_CHUNK = 10;

  for (let start = 0; start < totalPages; start += PAGES_PER_CHUNK) {
    const end = Math.min(start + PAGES_PER_CHUNK, totalPages);
    const indices = Array.from({ length: end - start }, (_, i) => start + i);
    const newDoc = await PDFDocument.create();
    const copied = await newDoc.copyPages(srcDoc, indices);
    for (const page of copied) newDoc.addPage(page);
    const bytes = await newDoc.save();
    chunks.push({ b64: Buffer.from(bytes).toString("base64"), pageCount: end - start });
  }
  return chunks;
}

interface ContentItem {
  type: string;
  source?: { type: string; media_type: string; data: string };
  text?: string;
}

function buildBatches(pdfChunks: PageChunk[], imageFiles: ContentItem[]): ContentItem[][] {
  const batches: ContentItem[][] = [];
  let currentBatch: ContentItem[] = [];
  let currentSize = 0;

  for (const img of imageFiles) {
    const size = img.source?.data?.length || 0;
    if (currentSize + size > MAX_BATCH_BYTES && currentBatch.length > 0) {
      batches.push(currentBatch);
      currentBatch = [];
      currentSize = 0;
    }
    currentBatch.push(img);
    currentSize += size;
  }

  for (const chunk of pdfChunks) {
    const size = chunk.b64.length;
    if (currentSize + size > MAX_BATCH_BYTES && currentBatch.length > 0) {
      batches.push(currentBatch);
      currentBatch = [];
      currentSize = 0;
    }
    currentBatch.push({
      type: "document",
      source: { type: "base64", media_type: "application/pdf", data: chunk.b64 },
    });
    currentSize += size;
  }

  if (currentBatch.length > 0) batches.push(currentBatch);
  return batches;
}

function repairJson(raw: string): string {
  let s = raw.trim();
  if (!s.startsWith("{") && !s.startsWith("[")) return s;

  const lastValidEnd = Math.max(s.lastIndexOf("}"), s.lastIndexOf("]"));
  if (lastValidEnd > 0) {
    const afterLast = s.slice(lastValidEnd + 1).trim();
    if (afterLast && !afterLast.startsWith(",") && !afterLast.startsWith("}") && !afterLast.startsWith("]")) {
      s = s.slice(0, lastValidEnd + 1);
    }
  }

  let braces = 0, brackets = 0, inString = false, escape = false;
  for (const ch of s) {
    if (escape) { escape = false; continue; }
    if (ch === "\\") { escape = true; continue; }
    if (ch === '"') { inString = !inString; continue; }
    if (inString) continue;
    if (ch === "{") braces++;
    if (ch === "}") braces--;
    if (ch === "[") brackets++;
    if (ch === "]") brackets--;
  }

  if (inString) {
    s += '"';
    const lastColon = s.lastIndexOf(":");
    const lastComma = s.lastIndexOf(",");
    if (lastColon > lastComma) {
      s += "";
    }
  }

  const trailingJunk = /,\s*$/.exec(s);
  if (trailingJunk) s = s.slice(0, -trailingJunk[0].length);

  while (brackets > 0) { s += "]"; brackets--; }
  while (braces > 0) { s += "}"; braces--; }

  try {
    JSON.parse(s);
    return s;
  } catch {
    let attempt = s;
    for (let i = 0; i < 5; i++) {
      const lastComma = attempt.lastIndexOf(",");
      const lastBrace = Math.max(attempt.lastIndexOf("}"), attempt.lastIndexOf("]"));
      if (lastComma > lastBrace && lastComma > 0) {
        attempt = attempt.slice(0, lastComma) + attempt.slice(lastComma + 1);
      } else {
        break;
      }
      try {
        JSON.parse(attempt);
        return attempt;
      } catch {
        continue;
      }
    }

    return s;
  }
}

async function analyseContentBatch(
  client: Anthropic,
  contentItems: ContentItem[],
  batchLabel: string,
): Promise<string> {
  const content = [
    ...contentItems,
    { type: "text" as const, text: `Analyze these architectural drawings (${batchLabel}). Extract complete millwork scope as JSON.` },
  ];

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 16000,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: content as Anthropic.MessageCreateParams["messages"][0]["content"] }],
  });

  let raw = response.content[0].type === "text" ? response.content[0].text.trim() : "";
  raw = raw.replace(/```json/g, "").replace(/```/g, "").trim();
  return raw;
}

function mergeResultsLocal(partialResults: string[]): any {
  const parsed: any[] = [];
  for (const raw of partialResults) {
    try {
      parsed.push(JSON.parse(repairJson(raw)));
    } catch {
      // skip unparseable batch
    }
  }

  if (parsed.length === 0) return null;
  if (parsed.length === 1) return parsed[0];

  const merged: any = {
    projectType: parsed.find(p => p.projectType)?.projectType || "",
    buildingLevels: 0,
    drawingTypesFound: [] as string[],
    detailingLevel: "Standard",
    detailingReason: "",
    totalItems: 0,
    totalBaseHours: 0,
    scopeSummary: { casework: { count: 0, hours: 0 }, millwork: { count: 0, hours: 0 }, trim: { count: 0, hours: 0 }, countertop: { count: 0, hours: 0 }, doors: { count: 0, hours: 0 }, specialty: { count: 0, hours: 0 } },
    projectCrux: "",
    keyRisks: [] as any[],
    rfis: [] as any[],
    riskAnalysis: [] as any[],
    projectReport: { executiveSummary: "", complexityRating: "", complexityFactors: [] as string[], drawingCoverage: {} as any, recommendations: [] as string[] },
    levels: [] as any[],
  };

  const drawingTypesSet = new Set<string>();
  const levelMap = new Map<string, any>();
  const cruxParts: string[] = [];
  const summaryParts: string[] = [];
  const complexityFactorsSet = new Set<string>();
  const recommendationsSet = new Set<string>();

  for (const p of parsed) {
    if (p.drawingTypesFound) for (const d of p.drawingTypesFound) drawingTypesSet.add(d);

    if (p.detailingLevel && p.detailingLevel !== "Standard") {
      merged.detailingLevel = p.detailingLevel;
      merged.detailingReason = p.detailingReason || merged.detailingReason;
    }

    if (p.projectCrux) cruxParts.push(p.projectCrux);

    if (p.keyRisks) merged.keyRisks.push(...p.keyRisks);

    if (p.rfis) {
      for (const rfi of p.rfis) {
        merged.rfis.push(rfi);
      }
    }

    if (p.riskAnalysis) {
      for (const risk of p.riskAnalysis) {
        merged.riskAnalysis.push(risk);
      }
    }

    if (p.projectReport) {
      if (p.projectReport.executiveSummary) summaryParts.push(p.projectReport.executiveSummary);
      if (p.projectReport.complexityRating && p.projectReport.complexityRating !== "") {
        const ratings = ["Low", "Medium", "High", "Very High"];
        const curIdx = ratings.indexOf(merged.projectReport.complexityRating);
        const newIdx = ratings.indexOf(p.projectReport.complexityRating);
        if (newIdx > curIdx) merged.projectReport.complexityRating = p.projectReport.complexityRating;
      }
      if (p.projectReport.complexityFactors) for (const f of p.projectReport.complexityFactors) complexityFactorsSet.add(f);
      if (p.projectReport.drawingCoverage) Object.assign(merged.projectReport.drawingCoverage, p.projectReport.drawingCoverage);
      if (p.projectReport.recommendations) for (const r of p.projectReport.recommendations) recommendationsSet.add(r);
    }

    if (p.scopeSummary) {
      for (const cat of Object.keys(merged.scopeSummary)) {
        if (p.scopeSummary[cat]) {
          merged.scopeSummary[cat].count += p.scopeSummary[cat].count || 0;
          merged.scopeSummary[cat].hours += p.scopeSummary[cat].hours || 0;
        }
      }
    }

    if (p.levels) {
      for (const level of p.levels) {
        const key = level.level || "Unknown";
        if (!levelMap.has(key)) {
          levelMap.set(key, { level: key, rooms: [] });
        }
        const existing = levelMap.get(key);
        if (level.rooms) {
          for (const room of level.rooms) {
            const existingRoom = existing.rooms.find((r: any) => r.room === room.room);
            if (existingRoom && room.items) {
              existingRoom.items.push(...room.items);
            } else {
              existing.rooms.push(room);
            }
          }
        }
      }
    }

    merged.totalItems += p.totalItems || 0;
    merged.totalBaseHours += p.totalBaseHours || 0;
  }

  merged.drawingTypesFound = Array.from(drawingTypesSet);
  merged.levels = Array.from(levelMap.values());
  merged.buildingLevels = merged.levels.length;
  merged.projectCrux = cruxParts.join(" ");
  merged.projectReport.executiveSummary = summaryParts.join(" ");
  merged.projectReport.complexityFactors = Array.from(complexityFactorsSet);
  merged.projectReport.recommendations = Array.from(recommendationsSet);

  let rfiIdx = 1;
  for (const rfi of merged.rfis) {
    rfi.id = `RFI-${String(rfiIdx).padStart(3, "0")}`;
    rfiIdx++;
  }
  let riskIdx = 1;
  for (const risk of merged.riskAnalysis) {
    risk.id = `RISK-${String(riskIdx).padStart(3, "0")}`;
    riskIdx++;
  }

  return merged;
}

router.get("/analyse/status/:jobId", (req, res): void => {
  const job = activeJobs.get(req.params.jobId);
  if (!job) {
    res.json({ status: "not_found" });
    return;
  }
  if (job.status === "done") {
    const result = { status: "done", progress: 100, message: job.message, scope: job.result };
    activeJobs.delete(req.params.jobId);
    res.json(result);
  } else if (job.status === "error") {
    const result = { status: "error", progress: job.progress, message: job.message, error: job.error };
    activeJobs.delete(req.params.jobId);
    res.json(result);
  } else {
    res.json({ status: job.status, progress: job.progress, message: job.message });
  }
});

router.post("/analyse", async (req, res): Promise<void> => {
  const jobId = crypto.randomBytes(8).toString("hex");
  const job = { status: "preparing", progress: 5, message: "Preparing drawings for analysis...", startedAt: Date.now() };
  activeJobs.set(jobId, job);

  res.json({ ok: true, jobId });

  const data = req.body;
  const archFiles = data.archFiles || [];
  const sampleFiles = data.sampleFiles || [];

  const client = new Anthropic({
    baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
    apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
  });

  try {
    job.progress = 10;
    job.message = "Splitting PDF pages into chunks...";

    const allChunks: PageChunk[] = [];
    const imageContent: ContentItem[] = [];

    for (const f of [...archFiles, ...sampleFiles]) {
      const mt = f.type || "application/pdf";
      if (mt === "application/pdf") {
        const chunks = await splitPdfToChunks(f.data);
        allChunks.push(...chunks);
      } else if (mt.startsWith("image/")) {
        imageContent.push({ type: "image", source: { type: "base64", media_type: mt, data: f.data } });
      }
    }

    const totalPages = allChunks.reduce((s, c) => s + c.pageCount, 0);
    job.progress = 20;
    job.message = `Found ${totalPages} pages. Building AI analysis batches...`;

    const batches = buildBatches(allChunks, imageContent);

    if (batches.length === 1) {
      job.progress = 30;
      job.status = "analyzing";
      job.message = `Analyzing ${totalPages} pages — AI is reading your drawings...`;

      const raw = await analyseContentBatch(client, batches[0], `${totalPages} pages`);
      let scope: any;
      try {
        scope = JSON.parse(repairJson(raw));
      } catch (parseErr) {
        req.log.warn({ parseErr, rawLength: raw.length }, "JSON parse failed after repair, using fallback");
        scope = fallbackScope();
      }

      job.status = "done";
      job.progress = 100;
      job.message = "Analysis complete!";
      job.result = scope;
    } else {
      job.progress = 25;
      job.status = "analyzing";
      job.message = `Processing ${batches.length} batches in parallel — AI is reading your drawings...`;

      let completedBatches = 0;
      const batchPromises = batches.map(async (batch, i) => {
        const result = await analyseContentBatch(client, batch, `batch ${i + 1} of ${batches.length}`);
        completedBatches++;
        job.progress = 25 + Math.round((completedBatches / batches.length) * 50);
        job.message = `Completed batch ${completedBatches} of ${batches.length}...`;
        return result;
      });
      const partialResults = await Promise.all(batchPromises);

      job.progress = 85;
      job.status = "merging";
      job.message = "Merging results from all batches...";

      const scope = mergeResultsLocal(partialResults) || fallbackScope();

      job.status = "done";
      job.progress = 100;
      job.message = "Analysis complete!";
      job.result = scope;
    }
  } catch (e: unknown) {
    const errorMessage = e instanceof Error ? e.message : String(e);
    req.log.error({ err: e }, "Analysis failed");
    job.status = "error";
    job.message = "Analysis failed";
    job.error = errorMessage;
    job.result = fallbackScope();
  }
});

export default router;
