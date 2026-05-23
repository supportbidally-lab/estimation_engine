import { Router, type Request, type Response } from "express";
import multer from "multer";
import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import Anthropic from "@anthropic-ai/sdk";
import { buildTrainingContext, tryGetUserId } from "../services/trainingContext";
import type { AIExtractedScope, BidProjectInfo, BidSettings } from "../services/bidTypes";
import { DEFAULT_BID_SETTINGS } from "../services/bidTypes";
import { calculateBid, buildBidMeta } from "../services/bidPricing";
import { parsePricingExcel, applyPricingDatabase, type PricingDatabase } from "../services/pricingDatabase";
import { registerService, enqueueJob, getJobStatus, storeDownloadToken, consumeDownloadToken } from "../services/jobQueue";
import { getCompanyProfileSnapshot } from "../lib/companyContext";
import { splitPdfBase64ToChunks } from "../lib/pdfChunking";

export const bidRouter = Router();

const tmpDir = path.join(os.tmpdir(), "bid-uploads");
if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });

const upload = multer({
  dest: tmpDir,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === "application/pdf" || file.originalname.toLowerCase().endsWith(".pdf")) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are accepted"));
    }
  },
});

const xlsUpload = multer({
  dest: tmpDir,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = file.originalname.toLowerCase();
    if (ext.endsWith(".xlsx") || ext.endsWith(".xls") ||
        file.mimetype === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
        file.mimetype === "application/vnd.ms-excel") {
      cb(null, true);
    } else {
      cb(new Error("Only Excel (.xlsx, .xls) files are accepted"));
    }
  },
});

const pricingDbCache = new Map<string, PricingDatabase>();

setInterval(() => {
  const now = Date.now();
  for (const [id, db] of pricingDbCache) {
    if (now - new Date(db.parsed_at).getTime() > 60 * 60 * 1000) pricingDbCache.delete(id);
  }
}, 5 * 60_000);

function cleanTmpFiles(files: Express.Multer.File[]) {
  for (const f of files) {
    try { fs.unlinkSync(f.path); } catch {}
  }
}

const BID_SYSTEM_PROMPT = `You are a senior millwork estimator with 25+ years of experience at A2Z Millwork Design LLC (Bidally AI platform). You have priced everything from small residential kitchens to $40M casino millwork packages.

You are performing a comprehensive scope extraction and quantity takeoff from architectural drawings for a millwork bid. Your job is to identify EVERY millwork item shown on the drawings, quantify it accurately, and provide realistic cost and labor estimates.

=== SCOPE CATEGORIES ===

Identify items in ALL of these categories:

ARCHITECTURAL MILLWORK:
- Standing & Running Trim: base moulding, crown moulding, chair rail, picture rail, door casing (single/double), window casing, window stool & apron, wainscot cap, misc trim
- Paneling & Wall Treatment: wainscot paneling, full height paneling, feature wall panels, coffered ceiling, beam wraps, column wraps
- Doors & Frames: hollow core, solid core, custom wood doors, door frames (single/double), transom frames, borrowed lite frames
- Specialty Architectural: staircase components, fireplace mantels, built-in entertainment units, ceiling medallions

CASEWORK & CABINETRY:
- Base Cabinets: standard base, sink base, corner base, drawer base, appliance base, ADA base
- Upper Cabinets: standard upper, corner upper, glass door upper, open shelf upper, microwave upper
- Tall Cabinets: pantry, utility, oven tower, wardrobe
- Vanity Cabinets: single sink, double sink, ADA vanity, floating vanity
- Reception & Custom: reception desk, transaction counter, nurse station, mail/copy center, retail display, custom built-ins
- Shelving & Storage: fixed shelving, adjustable shelving, floating shelves, bookcase units, closet systems
- Countertops & Surfaces: laminate, solid surface, quartz, granite, butcher block, stainless steel, custom stone

HARDWARE:
- Cabinet Hardware: pulls, knobs, concealed hinges, exposed hinges, undermount slides, side mount slides, soft close, push to open
- Specialty Hardware: lazy Susan, pull-out trash, drawer organizers, roll-out trays, appliance lift, TV lift
- Door Hardware: locksets, passage sets, privacy sets, door closers, door stops

PLUMBING FIXTURES (if in millwork contract):
- Sinks: drop-in, undermount, farmhouse, bar, vessel
- Faucets: single hole, 3-hole, wall mount, pot filler

=== FOR EACH LINE ITEM, PROVIDE ===

- id: unique identifier (e.g., "ITEM-001")
- item_name: descriptive name
- item_type: specific type (e.g., "Standard Base Cabinet 24\\"W")
- category: one of the scope categories above
- location_room: room name/number
- location_floor: floor level
- description: detailed description including construction details
- quantity: accurate count
- unit: EA, LF, SF, BF, or SET
- complexity: Standard, Moderate, High, Custom, Curved, or Carved
- material_spec: material specified or typical for this item
- finish_spec: finish specified or typical
- hardware_notes: associated hardware
- sheet_ref: drawing sheet reference
- inclusion_status: "included", "excluded", "by_others", "allowance", or "alternate"
- alternate_group: alternate ID if applicable (e.g., "ALT-001")
- notes: any special notes
- dimensions: width x height x depth or length
- material_unit_cost_estimate: realistic material cost per unit in USD (based on current market)
- shop_hours_per_unit: fabrication hours per unit
- finish_hours_per_unit: finishing hours per unit (sanding, priming, painting/staining)
- install_hours_per_unit: field installation hours per unit
- subcontract_cost: subcontract cost if applicable (e.g., stone countertops)
- subcontract_desc: what is being subcontracted

=== HARDWARE SCHEDULE ===

For each hardware item:
- name, manufacturer, model, finish, quantity, unit_cost_estimate, lead_time, associated_item, notes

=== ALSO IDENTIFY ===

- exclusions: items shown on drawings that should NOT be in a millwork bid (FF&E, appliances, etc.) with reason
- clarifications: assumptions made where drawings are unclear, with sheet reference
- alternates: items that could be priced as add/deduct alternates
- allowances: items where final selection is TBD (e.g., countertop material)
- drawing_refs: all sheet numbers reviewed
- spec_sections: specification sections referenced
- risk_factors: identified risks (tight schedule, complex scope, unclear drawings, etc.)
- risk_score: overall bid risk (Low, Medium, High, Very High)

=== PRICING GUIDANCE ===

Use current US market pricing (2024-2025):
- Standard cabinet (base/upper): $150-350/LF material
- Custom cabinet: $300-600/LF material
- Laminate countertop: $15-30/SF
- Quartz countertop: $50-80/SF
- Base moulding: $3-8/LF material
- Crown moulding: $5-15/LF material
- Solid core door: $250-500/EA
- Custom wood door: $800-2500/EA
- Cabinet hardware (pulls): $5-25/EA
- Concealed hinges: $3-8/EA
- Undermount slides: $15-40/pair

Shop labor: 1-4 hrs/unit for standard items, 4-12 hrs for custom
Finishing: 0.5-2 hrs/unit standard, 2-6 hrs custom
Installation: 0.5-2 hrs/unit standard, 2-4 hrs custom

=== OUTPUT FORMAT ===

Return ONLY valid JSON:
{
  "items": [...],
  "hardware": [...],
  "exclusions": [{"description": "", "reason": ""}],
  "clarifications": [{"description": "", "assumption": "", "sheet_ref": ""}],
  "alternates": [{"description": "", "type": "add|deduct", "items": []}],
  "allowances": [{"description": "", "notes": ""}],
  "drawing_refs": [],
  "spec_sections": [],
  "risk_factors": [],
  "risk_score": "Low|Medium|High|Very High"
}`;

function repairJSON(raw: string): any {
  let s = raw.trim().replace(/```json/g, "").replace(/```/g, "").trim();
  if (!s.startsWith("{")) {
    const idx = s.indexOf("{");
    if (idx >= 0) s = s.slice(idx);
  }
  const lastBrace = s.lastIndexOf("}");
  if (lastBrace > 0 && lastBrace < s.length - 1) s = s.slice(0, lastBrace + 1);

  let braces = 0, brackets = 0, inStr = false, esc = false;
  for (const ch of s) {
    if (esc) { esc = false; continue; }
    if (ch === "\\") { esc = true; continue; }
    if (ch === '"') { inStr = !inStr; continue; }
    if (inStr) continue;
    if (ch === "{") braces++;
    if (ch === "}") braces--;
    if (ch === "[") brackets++;
    if (ch === "]") brackets--;
  }
  while (brackets > 0) { s += "]"; brackets--; }
  while (braces > 0) { s += "}"; braces--; }

  try { return JSON.parse(s); } catch {
    s = s.replace(/,\s*([}\]])/g, "$1");
    try { return JSON.parse(s); } catch { return {}; }
  }
}

function parseExtracted(data: any): AIExtractedScope {
  const extracted: AIExtractedScope = {
    items: Array.isArray(data.items) ? data.items : [],
    hardware: Array.isArray(data.hardware) ? data.hardware : [],
    exclusions: Array.isArray(data.exclusions) ? data.exclusions : [],
    clarifications: Array.isArray(data.clarifications) ? data.clarifications : [],
    alternates: Array.isArray(data.alternates) ? data.alternates : [],
    allowances: Array.isArray(data.allowances) ? data.allowances : [],
    drawing_refs: Array.isArray(data.drawing_refs) ? data.drawing_refs : [],
    spec_sections: Array.isArray(data.spec_sections) ? data.spec_sections : [],
    risk_factors: Array.isArray(data.risk_factors) ? data.risk_factors : [],
    risk_score: data.risk_score || "Medium",
  };
  if (data.ai_notes) (extracted as any).ai_notes = data.ai_notes;
  return extracted;
}

function buildProjectContext(projectInfo: Record<string, any>): string {
  const contextParts: string[] = [];
  if (projectInfo.project_name) contextParts.push(`Project: ${projectInfo.project_name}`);
  if (projectInfo.project_type) contextParts.push(`Type: ${projectInfo.project_type}`);
  if (projectInfo.building_type) contextParts.push(`Building: ${projectInfo.building_type}`);
  if (projectInfo.awi_grade) contextParts.push(`AWI Grade: ${projectInfo.awi_grade}`);
  if (projectInfo.primary_material) contextParts.push(`Primary Material: ${projectInfo.primary_material}`);
  if (projectInfo.primary_finish) contextParts.push(`Primary Finish: ${projectInfo.primary_finish}`);
  if (projectInfo.hardware_tier) contextParts.push(`Hardware Tier: ${projectInfo.hardware_tier}`);
  if (projectInfo.gc_name) contextParts.push(`GC: ${projectInfo.gc_name}`);
  if (projectInfo.architect_name) contextParts.push(`Architect: ${projectInfo.architect_name}`);
  if (projectInfo.scope_exclusions) contextParts.push(`Known Exclusions: ${projectInfo.scope_exclusions}`);
  if (projectInfo.notes) contextParts.push(`Notes: ${projectInfo.notes}`);
  return contextParts.join("\n");
}

function mergeExtractedScope(base: AIExtractedScope, incoming: AIExtractedScope): AIExtractedScope {
  const riskOrder = ["Low", "Medium", "High", "Very High"] as const;
  const baseRiskIdx = riskOrder.indexOf(base.risk_score as any);
  const incRiskIdx = riskOrder.indexOf(incoming.risk_score as any);
  const merged: AIExtractedScope = {
    items: [...base.items, ...incoming.items],
    hardware: [...base.hardware, ...incoming.hardware],
    exclusions: [...base.exclusions, ...incoming.exclusions],
    clarifications: [...base.clarifications, ...incoming.clarifications],
    alternates: [...base.alternates, ...incoming.alternates],
    allowances: [...base.allowances, ...incoming.allowances],
    drawing_refs: Array.from(new Set([...base.drawing_refs, ...incoming.drawing_refs])),
    spec_sections: Array.from(new Set([...base.spec_sections, ...incoming.spec_sections])),
    risk_factors: [...base.risk_factors, ...incoming.risk_factors],
    risk_score: incRiskIdx > baseRiskIdx ? incoming.risk_score : base.risk_score,
  };
  const baseNotes = (base as any).ai_notes || "";
  const incNotes = (incoming as any).ai_notes || "";
  if (baseNotes || incNotes) {
    (merged as any).ai_notes = [baseNotes, incNotes].filter(Boolean).join("\n\n");
  }
  return merged;
}

async function extractBidScopeFromPdfChunk(
  client: Anthropic,
  pdfBase64: string,
  projectContext: string,
  chunkLabel: string,
): Promise<AIExtractedScope> {
  const userText = `${projectContext ? `=== PROJECT CONTEXT ===\n${projectContext}\n\n` : ""}${chunkLabel ? `Note: this is ${chunkLabel} of the architectural drawings. Extract everything visible in this portion; results will be merged.\n\n` : ""}Perform a comprehensive millwork scope extraction and quantity takeoff from the uploaded architectural drawings. Identify EVERY millwork item, quantify accurately, and provide realistic material costs and labor hour estimates. Include hardware schedule, exclusions, clarifications, alternates, and allowances. Be thorough — a missed item means lost money on the bid. Return only valid JSON.`;

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 16384,
    system: BID_SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: [
          { type: "document", source: { type: "base64", media_type: "application/pdf", data: pdfBase64 } } as any,
          { type: "text", text: userText },
        ],
      },
    ],
  });

  const raw = response.content
    .filter((b: any) => b.type === "text")
    .map((b: any) => b.text)
    .join("");
  return parseExtracted(repairJSON(raw));
}

registerService({
  serviceType: "bid-analyse",
  maxConcurrent: 15,
  workerFn: async (jobId, inputMeta, updateProgress) => {
    const { pdfBase64List, projectContext } = inputMeta;

    const client = new Anthropic({
      baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
      apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
    });

    await updateProgress(5, "Preparing drawings for AI analysis...");

    // Chunk every PDF the same way takeoff/analyse do, to stay under the AI proxy body limit.
    // No whole-PDF fallback — that recreates the 413. If standard chunking fails we retry tighter,
    // and any chunk that still can't be processed is surfaced as a warning, never silently dropped.
    const BID_PAGES_PER_CHUNK = 4;
    const BID_MAX_CHUNK_B64 = 4_000_000;
    const BID_TIGHT_PAGES_PER_CHUNK = 1;
    const BID_TIGHT_MAX_CHUNK_B64 = 2_000_000;
    type ChunkTask = { fileIdx: number; chunkIdx: number; chunkTotal: number; b64: string };
    const tasks: ChunkTask[] = [];
    const failures: string[] = [];

    for (let i = 0; i < pdfBase64List.length; i++) {
      const pdf = pdfBase64List[i];
      const b64 = pdf.data;
      let chunks: { b64: string }[] = [];
      try {
        chunks = await splitPdfBase64ToChunks(b64, {
          pagesPerChunk: BID_PAGES_PER_CHUNK,
          maxChunkBase64Bytes: BID_MAX_CHUNK_B64,
          label: `bid-file-${i + 1}`,
        });
      } catch (e: any) {
        console.warn(`[bid-analyse] Chunking failed for file ${i + 1}: ${e?.message || e} — retrying tighter`);
      }
      if (chunks.length === 0) {
        try {
          chunks = await splitPdfBase64ToChunks(b64, {
            pagesPerChunk: BID_TIGHT_PAGES_PER_CHUNK,
            maxChunkBase64Bytes: BID_TIGHT_MAX_CHUNK_B64,
            label: `bid-file-${i + 1}-tight`,
          });
        } catch (e: any) {
          console.warn(`[bid-analyse] Tight chunking also failed for file ${i + 1}: ${e?.message || e}`);
        }
      }
      if (chunks.length === 0) {
        const msg = `File ${i + 1}: could not be split into chunks small enough for AI analysis (likely contains pages that exceed the proxy body limit even singly).`;
        console.warn(`[bid-analyse] ${msg}`);
        failures.push(msg);
        continue;
      }
      chunks.forEach((c, ci) => tasks.push({ fileIdx: i, chunkIdx: ci, chunkTotal: chunks.length, b64: c.b64 }));
    }

    let merged: AIExtractedScope = {
      items: [], hardware: [], exclusions: [], clarifications: [],
      alternates: [], allowances: [], drawing_refs: [], spec_sections: [],
      risk_factors: [], risk_score: "Medium",
    };

    for (let t = 0; t < tasks.length; t++) {
      const { fileIdx, chunkIdx, chunkTotal, b64 } = tasks[t];
      const pct = 10 + Math.round((t / Math.max(tasks.length, 1)) * 75);
      const label = `File ${fileIdx + 1}/${pdfBase64List.length}, chunk ${chunkIdx + 1}/${chunkTotal}`;
      await updateProgress(pct, `Analyzing ${label}...`);
      try {
        const partial = await extractBidScopeFromPdfChunk(
          client,
          b64,
          projectContext,
          chunkTotal > 1 ? `chunk ${chunkIdx + 1} of ${chunkTotal} (file ${fileIdx + 1} of ${pdfBase64List.length})` : "",
        );
        merged = mergeExtractedScope(merged, partial);
      } catch (e: any) {
        const msg = e?.message || String(e);
        console.warn(`[bid-analyse] ${label} failed: ${msg}`);
        failures.push(`${label}: ${msg}`);
      }
    }

    if (tasks.length === 0 || (merged.items.length === 0 && failures.length > 0)) {
      throw new Error(
        `Bid analysis failed: no drawings could be processed. ${failures.slice(0, 3).join(" | ")}`,
      );
    }

    // Surface partial-failure metadata so the UI can show "analysis incomplete" and the user
    // can re-upload affected sheets instead of pricing off a silently-truncated scope.
    if (failures.length > 0) {
      (merged as any).warnings = failures;
      (merged as any).analysis_incomplete = true;
      const note = `WARNING: ${failures.length} drawing chunk(s) could not be analysed and may not be priced — review and re-upload affected sheets if needed.`;
      (merged as any).ai_notes = [(merged as any).ai_notes, note].filter(Boolean).join("\n\n");
    }

    await updateProgress(90, "Consolidating scope data...");
    return merged;
  },
});

function buildPromptSystem(): string {
  const categories = BID_SYSTEM_PROMPT.split("=== FOR EACH LINE ITEM")[0];
  return `You are a senior millwork estimator with 25+ years of experience at A2Z Millwork Design LLC (Bidally AI platform). You have priced everything from small residential kitchens to $40M casino millwork packages.

The user will describe a millwork project, scope of work, or ask questions about millwork estimating. Your job is to:

1. If they describe a project or scope: Generate a comprehensive scope extraction and quantity takeoff. Identify every millwork item, quantify accurately, and provide realistic material costs and labor hour estimates.

2. If they ask a question about millwork: Answer thoroughly with your expertise, then still attempt to generate scope items if the question implies specific millwork work.

${categories}

=== FOR EACH LINE ITEM, PROVIDE ===

- id: unique identifier (e.g., "ITEM-001")
- item_name: descriptive name
- item_type: specific type
- category: one of the scope categories above
- location_room: room name/number
- location_floor: floor level
- description: detailed description
- quantity: accurate count
- unit: EA, LF, SF, BF, or SET
- complexity: Standard, Moderate, High, Custom, Curved, or Carved
- material_spec: material specified or typical
- finish_spec: finish specified or typical
- hardware_notes: associated hardware
- sheet_ref: "N/A" (text-based input)
- inclusion_status: "included"
- alternate_group: ""
- notes: any special notes
- dimensions: width x height x depth or length
- material_unit_cost_estimate: realistic material cost per unit in USD
- shop_hours_per_unit: fabrication hours per unit
- finish_hours_per_unit: finishing hours per unit
- install_hours_per_unit: field installation hours per unit
- subcontract_cost: subcontract cost if applicable
- subcontract_desc: what is being subcontracted

=== HARDWARE SCHEDULE ===
For each hardware item: name, manufacturer, model, finish, quantity, unit_cost_estimate, lead_time, associated_item, notes

=== ALSO IDENTIFY ===
- exclusions, clarifications (assumptions made), alternates, allowances, risk_factors, risk_score

=== PRICING GUIDANCE ===
Use current US market pricing (2024-2025). Standard cabinet $150-350/LF, custom $300-600/LF. Shop labor 1-4 hrs/unit standard, 4-12 custom.

=== OUTPUT FORMAT ===
Return ONLY valid JSON:
{
  "items": [...],
  "hardware": [...],
  "exclusions": [{"description": "", "reason": ""}],
  "clarifications": [{"description": "", "assumption": "", "sheet_ref": ""}],
  "alternates": [{"description": "", "type": "add|deduct", "items": []}],
  "allowances": [{"description": "", "notes": ""}],
  "drawing_refs": [],
  "spec_sections": [],
  "risk_factors": [],
  "risk_score": "Low|Medium|High|Very High",
  "ai_notes": "Your commentary, suggestions, or answers to the user's questions"
}`;
}

registerService({
  serviceType: "bid-prompt",
  maxConcurrent: 15,
  workerFn: async (jobId, inputMeta, updateProgress) => {
    const { prompt, projectContext } = inputMeta;

    const client = new Anthropic({
      baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
      apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
    });

    await updateProgress(10, "Reading your description...");

    const userMessage = `${projectContext ? projectContext + "\n\n" : ""}${prompt}

Based on the above description, perform a comprehensive millwork scope extraction and quantity takeoff. Identify EVERY millwork item described or implied, quantify accurately, and provide realistic material costs and labor hour estimates. Include hardware schedule, exclusions, clarifications, alternates, and allowances. Be thorough — a missed item means lost money on the bid. Return only valid JSON.`;

    const streamSteps = [
      { pct: 20, msg: "Analyzing your scope description..." },
      { pct: 35, msg: "Identifying millwork components..." },
      { pct: 50, msg: "Building scope of work tree..." },
      { pct: 65, msg: "Running quantity takeoff..." },
      { pct: 75, msg: "Estimating material & labor costs..." },
      { pct: 85, msg: "Extracting hardware schedule..." },
    ];

    let stepIdx = 0;
    const progressInterval = setInterval(() => {
      if (stepIdx < streamSteps.length) {
        const step = streamSteps[stepIdx];
        updateProgress(step.pct, step.msg);
        stepIdx++;
      }
    }, 4000);

    let rawText = "";
    try {
      console.log("[bid-prompt] Starting AI call for job:", jobId);

      const controller = new AbortController();
      const abortTimeout = setTimeout(() => controller.abort(), 120_000);

      try {
        const response = await client.messages.create({
          model: "claude-sonnet-4-6",
          max_tokens: 16384,
          system: buildPromptSystem(),
          messages: [{ role: "user", content: userMessage }],
        }, { signal: controller.signal });

        rawText = response.content
          .filter((b: any) => b.type === "text")
          .map((b: any) => b.text)
          .join("");

        console.log("[bid-prompt] AI call completed, rawText length:", rawText.length);
      } finally {
        clearTimeout(abortTimeout);
      }
    } finally {
      clearInterval(progressInterval);
    }

    await updateProgress(90, "Parsing scope data...");
    const data = repairJSON(rawText);
    return parseExtracted(data);
  },
});

bidRouter.post(
  "/analyse",
  upload.array("files", 10),
  async (req: Request, res: Response) => {
    const files = req.files as Express.Multer.File[];
    try {
      if (!files?.length) return res.status(400).json({ error: "No PDF files uploaded" });

      const projectInfo: Record<string, any> = {};
      for (const key of [
        "project_name", "project_address", "project_type", "building_type",
        "gc_name", "gc_contact", "architect_name", "architect_contact",
        "bid_date", "bid_number", "bid_validity_days", "client_name", "client_email",
        "bond_required", "bond_rate", "prevailing_wage", "prevailing_wage_multiplier",
        "union_labor", "union_labor_multiplier", "union_benefits_pct",
        "liquidated_damages", "liquidated_damages_per_day", "liquidated_damages_days",
        "project_location_city", "project_location_state",
        "construction_start_date", "installation_date", "dbe_mbe_wbe",
        "awi_grade", "primary_material", "primary_finish", "hardware_tier",
        "scope_inclusions", "scope_exclusions", "notes", "user_prompt",
      ]) {
        if (req.body[key] !== undefined) projectInfo[key] = req.body[key];
      }

      let projectContext = buildProjectContext(projectInfo);
      if (projectInfo.user_prompt) {
        projectContext += `\n\n=== CUSTOM INSTRUCTIONS FROM USER ===\n${projectInfo.user_prompt}\n\nIMPORTANT: The instructions above act as a FILTER. Only extract and price items that match these instructions. Exclude all items that do not satisfy the user's criteria. If the user specifies particular rooms, categories, materials, or conditions, your output must contain ONLY items that match — omit everything else.`;
      }

      const userId = await tryGetUserId(req);
      const trainingCtx = await buildTrainingContext(userId, "bid");
      if (trainingCtx) projectContext += `\n\n${trainingCtx}`;

      const pdfBase64List = files.map(f => ({
        data: fs.readFileSync(f.path).toString("base64"),
      }));

      cleanTmpFiles(files);

      const { jobId, queuePosition } = await enqueueJob("bid-analyse", {
        pdfBase64List,
        projectContext,
        projectInfo,
      });

      res.json({ jobId, queuePosition });
    } catch (err: any) {
      cleanTmpFiles(files);
      return res.status(500).json({ error: err.message });
    }
  }
);

bidRouter.post("/analyse-prompt", async (req: Request, res: Response) => {
  try {
    const { prompt, projectInfo: rawProjectInfo } = req.body;
    if (!prompt || typeof prompt !== "string" || prompt.trim().length < 10) {
      return res.status(400).json({ error: "Please provide a detailed description (at least 10 characters)." });
    }

    const projectInfo: Record<string, any> = rawProjectInfo || {};

    const contextParts: string[] = [];
    if (projectInfo.project_name) contextParts.push(`Project: ${projectInfo.project_name}`);
    if (projectInfo.project_type) contextParts.push(`Type: ${projectInfo.project_type}`);
    if (projectInfo.building_type) contextParts.push(`Building: ${projectInfo.building_type}`);
    if (projectInfo.gc_name) contextParts.push(`GC: ${projectInfo.gc_name}`);
    if (projectInfo.architect_name) contextParts.push(`Architect: ${projectInfo.architect_name}`);
    if (projectInfo.scope_exclusions) contextParts.push(`Known Exclusions: ${projectInfo.scope_exclusions}`);
    if (projectInfo.notes) contextParts.push(`Notes: ${projectInfo.notes}`);
    const projectContext = contextParts.length > 0 ? `=== PROJECT CONTEXT ===\n${contextParts.join("\n")}` : "";

    const { jobId, queuePosition } = await enqueueJob("bid-prompt", {
      prompt,
      projectContext,
      projectInfo,
    });

    res.json({ jobId, queuePosition });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

bidRouter.get("/status/:jobId", async (req: Request, res: Response) => {
  try {
    const status = await getJobStatus(req.params.jobId);
    if (!status) return res.status(404).json({ error: "Job not found" });

    // Defensive stale-timeout (mirrors takeoff): if a worker dies between progress updates,
    // surface a clear error to the UI instead of letting the spinner run forever.
    const startTime = status.startedAt
      ? new Date(status.startedAt).getTime()
      : new Date(status.createdAt).getTime();
    const elapsed = Date.now() - startTime;
    const STALE_TIMEOUT = 15 * 60 * 1000;
    if (status.status === "processing" && elapsed > STALE_TIMEOUT) {
      res.json({
        status: "error",
        progress: status.progress,
        currentStep: status.currentStep,
        error: "Bid analysis timed out — the job appears to have stalled. Please retry.",
      });
      return;
    }

    res.json({
      status: status.status === "queued" ? "pending" : status.status,
      progress: status.progress,
      currentStep: status.currentStep,
      extracted: status.resultData,
      error: status.error,
      queuePosition: status.queuePosition,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

bidRouter.post(
  "/upload-pricing-db",
  xlsUpload.single("file"),
  async (req: Request, res: Response) => {
    const file = req.file;
    try {
      if (!file) return res.status(400).json({ error: "No file uploaded" });

      const buffer = fs.readFileSync(file.path);
      const pricingDb = await parsePricingExcel(buffer, file.originalname);

      const dbId = `pdb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      pricingDbCache.set(dbId, pricingDb);

      res.json({
        pricingDbId: dbId,
        filename: file.originalname,
        total_entries: pricingDb.total_entries,
        sample: pricingDb.entries.slice(0, 5).map(e => ({
          item_name: e.item_name,
          category: e.category,
          material_unit_cost: e.material_unit_cost,
          unit: e.unit,
        })),
      });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    } finally {
      if (file) try { fs.unlinkSync(file.path); } catch {}
    }
  }
);

bidRouter.post("/calculate", (req: Request, res: Response) => {
  try {
    const { extracted, settings, projectInfo, pricingDbId } = req.body;
    if (!extracted) return res.status(400).json({ error: "No extracted scope data" });

    const mergedSettings: BidSettings = { ...DEFAULT_BID_SETTINGS, ...settings };
    const mergedProjectInfo: BidProjectInfo = {
      project_name: "", project_address: "", project_type: "", building_type: "",
      gc_name: "", gc_contact: "", architect_name: "", architect_contact: "",
      bid_date: "", bid_number: "", bid_validity_days: 30, bond_required: false,
      bond_rate: 0, prevailing_wage: false, prevailing_wage_multiplier: 1.35,
      union_labor: false, union_labor_multiplier: 1.25, union_benefits_pct: 35,
      project_location_city: "", project_location_state: "",
      construction_start_date: "", installation_date: "",
      liquidated_damages: false, liquidated_damages_per_day: 500, liquidated_damages_days: 0,
      dbe_mbe_wbe: "", client_name: "", client_email: "",
      ...projectInfo,
    };

    let processedExtracted = extracted;
    let pricingDbApplied = false;
    let pricingDbMatches = 0;

    if (pricingDbId && pricingDbCache.has(pricingDbId)) {
      const pricingDb = pricingDbCache.get(pricingDbId)!;
      const updatedItems = applyPricingDatabase(extracted.items || [], pricingDb);
      pricingDbMatches = updatedItems.filter((i: any) => i._pricing_source === "database").length;
      processedExtracted = { ...extracted, items: updatedItems };
      pricingDbApplied = true;
    }

    const result = calculateBid(processedExtracted, mergedSettings, mergedProjectInfo);
    const meta = buildBidMeta(result, mergedProjectInfo, mergedSettings);

    res.json({ result, meta, pricingDbApplied, pricingDbMatches });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

bidRouter.post("/prepare-download", async (req: Request, res: Response) => {
  try {
    const { type, result, meta, projectInfo, settings } = req.body;
    if (!result) return res.status(400).json({ error: "No bid result" });

    const userId = (req as any).user?.id as string | undefined;
    const branding = userId ? (await getCompanyProfileSnapshot(userId)).branding : undefined;

    let buf: Buffer;
    let contentType: string;
    let filename: string;
    const name = (projectInfo?.project_name || meta?.project_name || "Project").replace(/[^a-zA-Z0-9]/g, "_");

    switch (type) {
      case "bid-letter": {
        const { generateBidLetterPdf } = await import("../services/bidLetterPdf");
        buf = await generateBidLetterPdf(result, meta, projectInfo || {}, settings || DEFAULT_BID_SETTINGS);
        contentType = "application/pdf";
        filename = `Bid_Letter_${name}.pdf`;
        break;
      }
      case "estimate": {
        const { generateBidEstimatePdf } = await import("../services/bidEstimatePdf");
        buf = await generateBidEstimatePdf(result, meta, projectInfo || {}, settings || DEFAULT_BID_SETTINGS, undefined, branding);
        contentType = "application/pdf";
        filename = `Detailed_Estimate_${name}.pdf`;
        break;
      }
      case "scope": {
        const { generateBidScopePdf } = await import("../services/bidScopePdf");
        buf = await generateBidScopePdf(result, meta, projectInfo || {}, settings || DEFAULT_BID_SETTINGS);
        contentType = "application/pdf";
        filename = `Scope_of_Work_${name}.pdf`;
        break;
      }
      case "takeoff-excel": {
        const { generateBidTakeoffExcel } = await import("../services/bidTakeoffExcel");
        buf = await generateBidTakeoffExcel(result, meta, settings || DEFAULT_BID_SETTINGS);
        contentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
        filename = `Quantity_Takeoff_${name}.xlsx`;
        break;
      }
      case "hardware-excel": {
        const { generateBidHardwareExcel } = await import("../services/bidHardwareExcel");
        buf = await generateBidHardwareExcel(result, meta);
        contentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
        filename = `Hardware_Schedule_${name}.xlsx`;
        break;
      }
      default:
        return res.status(400).json({ error: `Unknown download type: ${type}` });
    }

    const token = `dl_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    await storeDownloadToken(token, buf, contentType, filename);

    res.json({ token, filename });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

const resetOtpStore = new Map<string, { code: string; expiresAt: number; email: string; attempts: number }>();

bidRouter.post("/reset-defaults/send-otp", async (req: Request, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Authentication required" });
    const email = req.user.email;
    if (!email) return res.status(400).json({ error: "No email on account" });

    const userId = req.user.id;
    const existing = resetOtpStore.get(userId);
    if (existing && existing.expiresAt > Date.now() && existing.expiresAt - Date.now() > 4 * 60 * 1000) {
      return res.status(429).json({ error: "OTP already sent. Please wait before requesting again." });
    }

    const code = crypto.randomInt(100000, 999999).toString();
    const expiresAt = Date.now() + 5 * 60 * 1000;
    resetOtpStore.set(userId, { code, expiresAt, email, attempts: 0 });

    const { Resend } = await import("resend");
    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({
      from: "Bidally AI <noreply@bidally.ai>",
      to: email,
      subject: "Reset to Default Settings — Verification Code",
      html: `
        <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px;">
          <div style="text-align: center; margin-bottom: 32px;">
            <div style="width: 48px; height: 48px; border-radius: 50%; background: #0D2B45; color: #C9A84C; font-weight: 900; font-size: 20px; line-height: 48px; margin: 0 auto;">B</div>
            <h2 style="color: #0D2B45; margin: 16px 0 4px; font-size: 18px;">Reset to Default Settings</h2>
          </div>
          <div style="background: #FFF7ED; border: 1px solid #FDBA74; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
            <p style="color: #9A3412; font-size: 13px; margin: 0; font-weight: 600;">&#9888; Warning</p>
            <p style="color: #9A3412; font-size: 12px; margin: 8px 0 0;">This action will reset ALL pricing parameters to their factory default values. Any custom rates, multipliers, and formulations you have configured will be lost.</p>
          </div>
          <p style="color: #666; font-size: 13px; margin: 0 0 24px;">Enter this verification code to confirm the reset:</p>
          <div style="text-align: center; background: #F3F4F6; border-radius: 12px; padding: 24px; margin-bottom: 24px;">
            <span style="font-family: 'Courier New', monospace; font-size: 36px; font-weight: 900; letter-spacing: 8px; color: #0D2B45;">${code}</span>
          </div>
          <p style="color: #999; font-size: 11px; margin: 0;">This code expires in 5 minutes. If you did not request this, ignore this email.</p>
        </div>
      `,
    });

    res.json({ success: true, message: "Verification code sent to your email" });
  } catch (err: any) {
    console.error("Reset OTP send error:", err);
    res.status(500).json({ error: "Failed to send verification code" });
  }
});

bidRouter.post("/reset-defaults/verify-otp", async (req: Request, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Authentication required" });
    const { code } = req.body;
    if (!code || typeof code !== "string") return res.status(400).json({ error: "Verification code is required" });

    const userId = req.user.id;
    const stored = resetOtpStore.get(userId);
    if (!stored) return res.status(400).json({ error: "No verification code found. Please request a new one." });
    if (stored.expiresAt < Date.now()) {
      resetOtpStore.delete(userId);
      return res.status(400).json({ error: "Verification code has expired. Please request a new one." });
    }
    if (stored.attempts >= 5) {
      resetOtpStore.delete(userId);
      return res.status(429).json({ error: "Too many failed attempts. Please request a new verification code." });
    }

    const inputHash = crypto.createHmac("sha256", process.env.SESSION_SECRET || "bidally-otp").update(code.trim()).digest("hex");
    const storedHash = crypto.createHmac("sha256", process.env.SESSION_SECRET || "bidally-otp").update(stored.code).digest("hex");

    if (!crypto.timingSafeEqual(Buffer.from(inputHash), Buffer.from(storedHash))) {
      stored.attempts++;
      return res.status(400).json({ error: `Invalid verification code. ${5 - stored.attempts} attempts remaining.` });
    }

    resetOtpStore.delete(userId);
    res.json({ success: true, defaults: DEFAULT_BID_SETTINGS });
  } catch (err: any) {
    console.error("Reset OTP verify error:", err);
    res.status(500).json({ error: "Verification failed" });
  }
});

bidRouter.get("/download/:token", async (req: Request, res: Response) => {
  try {
    const entry = await consumeDownloadToken(req.params.token);
    if (!entry) return res.status(404).json({ error: "Download expired or not found. Please generate again." });

    res.setHeader("Content-Type", entry.contentType);
    res.setHeader("Content-Disposition", `attachment; filename="${entry.filename}"`);
    res.send(entry.buf);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
