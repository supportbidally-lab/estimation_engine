import { Router, type IRouter } from "express";
import Anthropic from "@anthropic-ai/sdk";
import { fallbackScope } from "../../lib/estimate";

const router: IRouter = Router();

const MAX_BATCH_BYTES = 20_000_000;

const SYSTEM_PROMPT = `You are a senior millwork estimator at A2Z Millwork Design LLC (AWI Gold Partner).
Analyze uploaded architectural PDF drawings. Extract ALL millwork scope as:
Level → Room/Area → Millwork Item

For each item: item name (specific), category (casework|millwork|trim|countertop|doors|specialty), unit (LF|SF|EA|LS), qty, baseHours (realistic drafting hours at Standard AWI Custom grade), drawingRefs, notes.

Also produce: RFIs for missing/ambiguous info (id RFI-001 format, subject, description, drawingRef, priority High|Medium|Low, discipline Millwork|Arch|MEP|GC), risk analysis (id RISK-001 format, title, description, severity Critical|High|Medium|Low, category Coordination|Material|Schedule|Code|MEP|Constructability, mitigation), and projectReport (executiveSummary, complexityRating Low|Medium|High|Very High, complexityFactors, drawingCoverage map, recommendations).

RESPOND WITH VALID JSON ONLY:
{"projectType":"","buildingLevels":0,"drawingTypesFound":[],"detailingLevel":"Standard","detailingReason":"","totalItems":0,"totalBaseHours":0,"scopeSummary":{"casework":{"count":0,"hours":0},"millwork":{"count":0,"hours":0},"trim":{"count":0,"hours":0},"countertop":{"count":0,"hours":0},"doors":{"count":0,"hours":0},"specialty":{"count":0,"hours":0}},"projectCrux":"","keyRisks":[],"rfis":[],"riskAnalysis":[],"projectReport":{"executiveSummary":"","complexityRating":"","complexityFactors":[],"drawingCoverage":{},"recommendations":[]},"levels":[{"level":"","rooms":[{"room":"","roomType":"","items":[{"item":"","category":"","unit":"","qty":0,"baseHours":0,"drawingRefs":[],"notes":""}]}]}]}`;

const MERGE_PROMPT = `You are a senior millwork estimator. Merge these partial analysis results into one unified JSON analysis. Deduplicate items, combine RFIs (re-number RFI-001...) and risks (RISK-001...), recalculate totals, write one unified projectCrux and projectReport. Same JSON format. RESPOND WITH VALID JSON ONLY.`;

interface ContentItem {
  type: string;
  source?: { type: string; media_type: string; data: string };
  text?: string;
}

function buildBatches(
  pdfFiles: { data: string; name?: string }[],
  imageFiles: ContentItem[],
): ContentItem[][] {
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

  for (const pdf of pdfFiles) {
    const size = pdf.data.length;
    if (currentSize + size > MAX_BATCH_BYTES && currentBatch.length > 0) {
      batches.push(currentBatch);
      currentBatch = [];
      currentSize = 0;
    }
    currentBatch.push({
      type: "document",
      source: {
        type: "base64",
        media_type: "application/pdf",
        data: pdf.data,
      },
    });
    currentSize += size;
  }

  if (currentBatch.length > 0) {
    batches.push(currentBatch);
  }

  return batches;
}

async function analyseContentBatch(
  client: Anthropic,
  contentItems: ContentItem[],
  batchLabel: string,
): Promise<string> {
  const content = [
    ...contentItems,
    {
      type: "text" as const,
      text: `Analyze these architectural drawings (${batchLabel}). Extract complete millwork scope as JSON.`,
    },
  ];

  const response = await client.messages.create({
    model: "claude-haiku-4-5-20250414",
    max_tokens: 5000,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: content as Anthropic.MessageCreateParams["messages"][0]["content"] }],
  });

  let raw =
    response.content[0].type === "text" ? response.content[0].text.trim() : "";
  raw = raw.replace(/```json/g, "").replace(/```/g, "").trim();
  return raw;
}

async function mergeResults(
  client: Anthropic,
  partialResults: string[],
): Promise<string> {
  const mergeContent = partialResults
    .map((r, i) => `--- BATCH ${i + 1} ---\n${r}`)
    .join("\n\n");

  const response = await client.messages.create({
    model: "claude-haiku-4-5-20250414",
    max_tokens: 5000,
    system: MERGE_PROMPT,
    messages: [
      {
        role: "user",
        content: `Merge these ${partialResults.length} partial results:\n\n${mergeContent}`,
      },
    ],
  });

  let raw =
    response.content[0].type === "text" ? response.content[0].text.trim() : "";
  raw = raw.replace(/```json/g, "").replace(/```/g, "").trim();
  return raw;
}

router.post("/analyse", async (req, res): Promise<void> => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  const heartbeat = setInterval(() => {
    res.write(`data: ${JSON.stringify({ type: "heartbeat" })}\n\n`);
  }, 10_000);

  const sendProgress = (message: string) => {
    res.write(`data: ${JSON.stringify({ type: "progress", message })}\n\n`);
  };

  try {
    const data = req.body;
    const archFiles = data.archFiles || [];
    const sampleFiles = data.sampleFiles || [];

    const client = new Anthropic({
      baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
      apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
    });

    sendProgress("Preparing drawings for analysis...");

    const pdfFiles: { data: string; name?: string }[] = [];
    const imageContent: ContentItem[] = [];

    for (const f of [...archFiles, ...sampleFiles]) {
      const mt = f.type || "application/pdf";
      if (mt === "application/pdf") {
        pdfFiles.push({ data: f.data, name: f.name });
      } else if (mt.startsWith("image/")) {
        imageContent.push({
          type: "image",
          source: {
            type: "base64",
            media_type: mt,
            data: f.data,
          },
        });
      }
    }

    sendProgress(`Processing ${pdfFiles.length} PDF(s). Starting AI analysis...`);

    const batches = buildBatches(pdfFiles, imageContent);

    if (batches.length === 1) {
      sendProgress("Analyzing all drawings in a single pass...");
      const raw = await analyseContentBatch(
        client,
        batches[0],
        `${pdfFiles.length} document(s)`,
      );
      const scope = JSON.parse(raw);

      clearInterval(heartbeat);
      res.write(`data: ${JSON.stringify({ type: "result", ok: true, scope })}\n\n`);
      res.end();
    } else {
      sendProgress(`Processing ${batches.length} batches in parallel...`);
      const batchPromises = batches.map((batch, i) =>
        analyseContentBatch(client, batch, `batch ${i + 1} of ${batches.length}`)
      );
      const partialResults = await Promise.all(batchPromises);

      sendProgress("Merging results from all batches...");
      const mergedRaw = await mergeResults(client, partialResults);
      const scope = JSON.parse(mergedRaw);

      clearInterval(heartbeat);
      res.write(`data: ${JSON.stringify({ type: "result", ok: true, scope })}\n\n`);
      res.end();
    }
  } catch (e: unknown) {
    clearInterval(heartbeat);
    const errorMessage = e instanceof Error ? e.message : String(e);
    req.log.error({ err: e }, "Analysis failed");
    res.write(`data: ${JSON.stringify({ type: "result", ok: false, error: errorMessage, scope: fallbackScope() })}\n\n`);
    res.end();
  }
});

export default router;
