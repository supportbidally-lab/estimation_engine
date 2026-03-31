import { Router, type IRouter } from "express";
import Anthropic from "@anthropic-ai/sdk";
import { PDFDocument } from "pdf-lib";
import { fallbackScope } from "../../lib/estimate";

const router: IRouter = Router();

const MAX_BATCH_BYTES = 4_500_000;

const SYSTEM_PROMPT = `You are a senior millwork estimator at A2Z Millwork Design LLC (AWI Gold Partner).
You are reviewing architectural PDF drawings uploaded by a client.

TASK: Analyze every uploaded drawing and extract ALL millwork-related scope, generate RFIs for missing/ambiguous information, and produce a risk analysis.

STRUCTURE your extraction exactly as:
Level → Room/Area → Millwork Item

For each item extract:
- item name (specific, e.g. "Base Cabinets BOH", not just "cabinets")
- category: casework | millwork | trim | countertop | doors | specialty
- unit: LF | SF | EA | LS
- qty: numeric estimate from drawings
- baseHours: realistic drafting hours at Standard AWI Custom grade
- drawingRefs: which sheets reference this item
- notes: dimensions, hardware, finish, coordination notes if visible

Also:
- Identify detailing level from sample work: Basic | Standard | Premium
- Note project type, building type, number of levels

RFI GENERATION:
- Identify ANY missing dimensions, unspecified hardware, ambiguous finishes, unclear details, missing sections/elevations, or coordination gaps
- Each RFI must have: id (RFI-001 format), subject, description, drawingRef, priority (High|Medium|Low), discipline (Millwork|Arch|MEP|GC)

RISK ANALYSIS:
- Flag coordination issues, material availability concerns, long-lead items, constructability concerns, MEP conflicts, code compliance questions
- Each risk must have: id (RISK-001 format), title, description, severity (Critical|High|Medium|Low), category (Coordination|Material|Schedule|Code|MEP|Constructability), mitigation

PROJECT REPORT:
- Provide a projectReport object with: executiveSummary (3-4 sentences), complexityRating (Low|Medium|High|Very High), complexityFactors (list), drawingCoverage (object mapping drawing types to "Complete"|"Partial"|"Missing"), recommendations (list of actionable items)

RESPOND WITH VALID JSON ONLY — no markdown, no preamble. Format:
{
  "projectType": "Commercial — K-12 School",
  "buildingLevels": 2,
  "drawingTypesFound": ["Floor Plan","RCP","Elevations","Millwork Schedule"],
  "detailingLevel": "Standard",
  "detailingReason": "Standard hardware callouts, section cuts per room elevation sheets",
  "totalItems": 24,
  "totalBaseHours": 148.5,
  "scopeSummary": {
    "casework": {"count": 12, "hours": 84},
    "millwork": {"count": 5, "hours": 42},
    "trim": {"count": 4, "hours": 12},
    "countertop": {"count": 2, "hours": 6},
    "doors": {"count": 0, "hours": 0},
    "specialty": {"count": 1, "hours": 4.5}
  },
  "projectCrux": "Three-sentence executive summary of the millwork scope.",
  "keyRisks": ["Risk 1", "Risk 2"],
  "rfis": [
    {
      "id": "RFI-001",
      "subject": "Missing hardware spec for Base Cabinets",
      "description": "Drawings call out soft-close hinges but do not specify manufacturer or model. Confirm Blum vs Grass vs equal.",
      "drawingRef": "A-401",
      "priority": "High",
      "discipline": "Millwork"
    }
  ],
  "riskAnalysis": [
    {
      "id": "RISK-001",
      "title": "Long-lead stone countertops",
      "description": "Natural stone countertops require 8-12 week lead time. Current schedule may not accommodate.",
      "severity": "High",
      "category": "Schedule",
      "mitigation": "Confirm material selection early and place order within 2 weeks of contract."
    }
  ],
  "projectReport": {
    "executiveSummary": "Detailed 3-4 sentence summary of the full project scope, complexity, and key considerations.",
    "complexityRating": "High",
    "complexityFactors": ["Multi-level scope", "Custom hardware", "Complex geometry"],
    "drawingCoverage": {
      "Floor Plans": "Complete",
      "RCPs": "Partial",
      "Elevations": "Complete",
      "Sections": "Missing",
      "Finish Schedule": "Complete"
    },
    "recommendations": ["Request missing RCP details before bid", "Confirm stone lead times"]
  },
  "levels": [
    {
      "level": "Level 1",
      "rooms": [
        {
          "room": "Kitchen — Room 101",
          "roomType": "kitchen",
          "items": [
            {
              "item": "Base Cabinets BOH",
              "category": "casework",
              "unit": "LF",
              "qty": 14,
              "baseHours": 3.5,
              "drawingRefs": ["A-101 Floor Plan", "A-401 Elevation"],
              "notes": "34.5 H x 24 D. Soft-close Blum hinges specified."
            }
          ]
        }
      ]
    }
  ]
}`;

const MERGE_PROMPT = `You are a senior millwork estimator. You have received multiple partial analysis results from different batches of architectural drawings for the SAME project.

TASK: Merge all the partial results into a single, unified analysis. Deduplicate items that appear in multiple batches. Combine all RFIs, risks, and scope items. Produce one coherent JSON output.

Rules:
- Merge all levels/rooms/items — deduplicate items that appear in multiple batches
- Combine all RFIs and re-number them sequentially (RFI-001, RFI-002, ...)
- Combine all risks and re-number them sequentially (RISK-001, RISK-002, ...)
- Recalculate totalItems, totalBaseHours, and scopeSummary from the merged data
- Write one unified projectCrux and projectReport covering the full project
- Use the same JSON format as the individual analyses

RESPOND WITH VALID JSON ONLY — no markdown, no preamble.`;

interface PagePdf {
  b64: string;
  pageIndex: number;
}

async function splitPdfToPages(b64Data: string): Promise<PagePdf[]> {
  const pdfBytes = Buffer.from(b64Data, "base64");
  const srcDoc = await PDFDocument.load(pdfBytes);
  const pageCount = srcDoc.getPageCount();
  const pages: PagePdf[] = [];

  for (let i = 0; i < pageCount; i++) {
    const newDoc = await PDFDocument.create();
    const [copied] = await newDoc.copyPages(srcDoc, [i]);
    newDoc.addPage(copied);
    const bytes = await newDoc.save();
    pages.push({
      b64: Buffer.from(bytes).toString("base64"),
      pageIndex: i,
    });
  }
  return pages;
}

interface ContentItem {
  type: string;
  source?: { type: string; media_type: string; data: string };
  text?: string;
}

function buildBatches(
  allPages: PagePdf[],
  imageFiles: ContentItem[],
): ContentItem[][] {
  const batches: ContentItem[][] = [];
  let currentBatch: ContentItem[] = [];
  let currentSize = 0;

  for (const img of imageFiles) {
    const size = img.source?.data?.length || 0;
    currentBatch.push(img);
    currentSize += size;
  }

  for (const page of allPages) {
    const pageSize = page.b64.length;
    if (currentSize + pageSize > MAX_BATCH_BYTES && currentBatch.length > 0) {
      batches.push(currentBatch);
      currentBatch = [];
      currentSize = 0;
    }
    currentBatch.push({
      type: "document",
      source: {
        type: "base64",
        media_type: "application/pdf",
        data: page.b64,
      },
    });
    currentSize += pageSize;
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
      text: `Analyze these architectural drawings (${batchLabel}). Extract the complete millwork scope of work as JSON. Be thorough — check every floor plan, RCP, elevation, and schedule sheet.`,
    },
  ];

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 8192,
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
    .map((r, i) => `--- BATCH ${i + 1} RESULT ---\n${r}`)
    .join("\n\n");

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 8192,
    system: MERGE_PROMPT,
    messages: [
      {
        role: "user",
        content: `Merge these ${partialResults.length} partial analysis results into one unified analysis:\n\n${mergeContent}`,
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

    const allPages: PagePdf[] = [];
    const imageContent: ContentItem[] = [];

    for (const f of [...archFiles, ...sampleFiles]) {
      const mt = f.type || "application/pdf";
      if (mt === "application/pdf") {
        const pages = await splitPdfToPages(f.data);
        allPages.push(...pages);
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

    sendProgress(`Found ${allPages.length} drawing page(s). Starting AI analysis...`);

    const batches = buildBatches(allPages, imageContent);

    if (batches.length === 1) {
      sendProgress("Processing all pages in a single pass...");
      const raw = await analyseContentBatch(
        client,
        batches[0],
        `all ${allPages.length} pages`,
      );
      const scope = JSON.parse(raw);

      clearInterval(heartbeat);
      res.write(`data: ${JSON.stringify({ type: "result", ok: true, scope })}\n\n`);
      res.end();
    } else {
      const partialResults: string[] = [];
      for (let i = 0; i < batches.length; i++) {
        sendProgress(`Analyzing batch ${i + 1} of ${batches.length}...`);
        const raw = await analyseContentBatch(
          client,
          batches[i],
          `batch ${i + 1} of ${batches.length}`,
        );
        partialResults.push(raw);
      }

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
