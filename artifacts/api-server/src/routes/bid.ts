import { Router, type Request, type Response } from "express";
import multer from "multer";
import fs from "fs";
import os from "os";
import path from "path";
import Anthropic from "@anthropic-ai/sdk";
import type { AIExtractedScope, BidProjectInfo, BidSettings } from "../services/bidTypes";
import { DEFAULT_BID_SETTINGS } from "../services/bidTypes";
import { calculateBid, buildBidMeta } from "../services/bidPricing";
import { parsePricingExcel, applyPricingDatabase, type PricingDatabase } from "../services/pricingDatabase";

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

const MAX_CONCURRENT = 3;

interface BidJob {
  status: "pending" | "processing" | "complete" | "error";
  progress: number;
  currentStep: string;
  extracted: AIExtractedScope | null;
  error: string;
  createdAt: number;
  projectInfo: Record<string, any>;
}

const jobs = new Map<string, BidJob>();

setInterval(() => {
  const now = Date.now();
  for (const [id, job] of jobs) {
    if (now - job.createdAt > 30 * 60 * 1000) jobs.delete(id);
  }
}, 60_000);

function makeJobId(): string {
  return `bid_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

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
- item_type: specific type (e.g., "Standard Base Cabinet 24\"W")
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

bidRouter.post(
  "/analyse",
  upload.array("files", 10),
  async (req: Request, res: Response) => {
    const files = req.files as Express.Multer.File[];
    try {
      if (!files?.length) return res.status(400).json({ error: "No PDF files uploaded" });

      const activeJobs = [...jobs.values()].filter(j => j.status === "pending" || j.status === "processing").length;
      if (activeJobs >= MAX_CONCURRENT) {
        cleanTmpFiles(files);
        return res.status(429).json({ error: "Too many concurrent analyses. Please try again later." });
      }

      const projectInfo: Record<string, any> = {};
      for (const key of [
        "project_name", "project_address", "project_type", "building_type",
        "gc_name", "gc_contact", "architect_name", "architect_contact",
        "bid_date", "bid_number", "bid_validity_days", "client_name", "client_email",
        "bond_required", "prevailing_wage", "union_labor", "liquidated_damages",
        "project_location_city", "project_location_state",
        "construction_start_date", "installation_date", "dbe_mbe_wbe",
        "awi_grade", "primary_material", "primary_finish", "hardware_tier",
        "scope_inclusions", "scope_exclusions", "notes",
      ]) {
        if (req.body[key] !== undefined) projectInfo[key] = req.body[key];
      }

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
      const projectContext = contextParts.join("\n");

      const jobId = makeJobId();
      jobs.set(jobId, {
        status: "pending", progress: 0, currentStep: "Queued...",
        extracted: null, error: "", createdAt: Date.now(), projectInfo,
      });

      res.json({ jobId });

      (async () => {
        const job = jobs.get(jobId)!;
        job.status = "processing";

        try {
          const client = new Anthropic({
            baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
            apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
          });

          const pdfBuffers: { name: string; buffer: Buffer }[] = [];
          for (const file of files) {
            pdfBuffers.push({ name: file.originalname, buffer: fs.readFileSync(file.path) });
          }

          job.progress = 10;
          job.currentStep = "Uploading drawings to AI engine...";

          const contentBlocks: any[] = [];
          for (const pdf of pdfBuffers) {
            contentBlocks.push({
              type: "document",
              source: { type: "base64", media_type: "application/pdf", data: pdf.buffer.toString("base64") },
            });
          }
          contentBlocks.push({
            type: "text",
            text: `${projectContext ? `=== PROJECT CONTEXT ===\n${projectContext}\n\n` : ""}Perform a comprehensive millwork scope extraction and quantity takeoff from the uploaded architectural drawings. Identify EVERY millwork item, quantify accurately, and provide realistic material costs and labor hour estimates. Include hardware schedule, exclusions, clarifications, alternates, and allowances. Be thorough — a missed item means lost money on the bid. Return only valid JSON.`,
          });

          job.progress = 20;
          job.currentStep = "AI analyzing drawings for scope extraction...";

          const streamSteps = [
            { pct: 30, msg: "Reading Division 06 specifications..." },
            { pct: 40, msg: "Walking through plans for millwork zones..." },
            { pct: 50, msg: "Pulling elevations & cross-referencing details..." },
            { pct: 60, msg: "Building scope of work tree..." },
            { pct: 70, msg: "Running quantity takeoff..." },
            { pct: 75, msg: "Extracting hardware schedule..." },
            { pct: 80, msg: "Identifying exclusions & alternates..." },
          ];

          let rawText = "";
          let streamStepIdx = 0;

          const stream = client.messages.stream({
            model: "claude-sonnet-4-6",
            max_tokens: 16384,
            system: BID_SYSTEM_PROMPT,
            messages: [{ role: "user", content: contentBlocks }],
          });

          stream.on("text", (text: string) => {
            rawText += text;
            const len = rawText.length;
            if (streamStepIdx < streamSteps.length) {
              const threshold = (streamStepIdx + 1) * 400;
              if (len > threshold) {
                const step = streamSteps[streamStepIdx];
                job.progress = step.pct;
                job.currentStep = step.msg;
                streamStepIdx++;
              }
            }
          });

          await stream.finalMessage();

          job.progress = 85;
          job.currentStep = "Parsing scope data...";

          const raw = rawText;
          const data = repairJSON(raw);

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

          job.progress = 95;
          job.currentStep = "Scope extraction complete";
          job.extracted = extracted;
          job.status = "complete";
          job.progress = 100;
          job.currentStep = "Complete";
        } catch (err: any) {
          job.status = "error";
          job.error = err.message || "Analysis failed";
        } finally {
          cleanTmpFiles(files);
        }
      })();
    } catch (err: any) {
      cleanTmpFiles(files);
      return res.status(500).json({ error: err.message });
    }
  }
);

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

bidRouter.post("/analyse-prompt", async (req: Request, res: Response) => {
  try {
    const { prompt, projectInfo: rawProjectInfo } = req.body;
    if (!prompt || typeof prompt !== "string" || prompt.trim().length < 10) {
      return res.status(400).json({ error: "Please provide a detailed description (at least 10 characters)." });
    }

    const activeJobs = [...jobs.values()].filter(j => j.status === "pending" || j.status === "processing").length;
    if (activeJobs >= MAX_CONCURRENT) {
      return res.status(429).json({ error: "Too many concurrent analyses. Please try again later." });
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
    const projectContext = contextParts.length > 0 ? `=== PROJECT CONTEXT ===\n${contextParts.join("\n")}\n\n` : "";

    const jobId = makeJobId();
    jobs.set(jobId, {
      status: "pending", progress: 0, currentStep: "Queued...",
      extracted: null, error: "", createdAt: Date.now(), projectInfo,
    });

    res.json({ jobId });

    (async () => {
      const job = jobs.get(jobId)!;
      job.status = "processing";

      try {
        const client = new Anthropic({
          baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
          apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
        });

        job.progress = 10;
        job.currentStep = "Reading your description...";

        const userMessage = `${projectContext}${prompt}

Based on the above description, perform a comprehensive millwork scope extraction and quantity takeoff. Identify EVERY millwork item described or implied, quantify accurately, and provide realistic material costs and labor hour estimates. Include hardware schedule, exclusions, clarifications, alternates, and allowances. Be thorough — a missed item means lost money on the bid. Return only valid JSON.`;

        const streamSteps = [
          { pct: 20, msg: "Analyzing your scope description..." },
          { pct: 35, msg: "Identifying millwork components..." },
          { pct: 50, msg: "Building scope of work tree..." },
          { pct: 65, msg: "Running quantity takeoff..." },
          { pct: 75, msg: "Estimating material & labor costs..." },
          { pct: 85, msg: "Extracting hardware schedule..." },
        ];

        let rawText = "";
        let streamStepIdx = 0;

        const progressInterval = setInterval(() => {
          if (streamStepIdx < streamSteps.length) {
            const step = streamSteps[streamStepIdx];
            job.progress = step.pct;
            job.currentStep = step.msg;
            streamStepIdx++;
          }
        }, 4000);

        try {
          console.log("[prompt-analyse] Starting AI call for job:", jobId);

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

            console.log("[prompt-analyse] AI call completed, rawText length:", rawText.length);
          } finally {
            clearTimeout(abortTimeout);
          }
        } finally {
          clearInterval(progressInterval);
        }

        job.progress = 90;
        job.currentStep = "Parsing scope data...";

        const data = repairJSON(rawText);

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

        job.progress = 95;
        job.currentStep = "Scope extraction complete";
        job.extracted = extracted;
        job.status = "complete";
        job.progress = 100;
        job.currentStep = "Complete";
      } catch (err: any) {
        job.status = "error";
        job.error = err.message || "Analysis failed";
      }
    })();
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

bidRouter.get("/status/:jobId", (req: Request, res: Response) => {
  const job = jobs.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: "Job not found" });

  res.json({
    status: job.status,
    progress: job.progress,
    currentStep: job.currentStep,
    extracted: job.status === "complete" ? job.extracted : undefined,
    error: job.error || undefined,
  });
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
      bond_rate: 0, prevailing_wage: false, union_labor: false,
      project_location_city: "", project_location_state: "",
      construction_start_date: "", installation_date: "",
      liquidated_damages: false, dbe_mbe_wbe: "", client_name: "", client_email: "",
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

const downloadCache = new Map<string, { buf: Buffer; contentType: string; filename: string; createdAt: number }>();

setInterval(() => {
  const now = Date.now();
  for (const [id, entry] of downloadCache) {
    if (now - entry.createdAt > 5 * 60 * 1000) downloadCache.delete(id);
  }
}, 60_000);

function makeDownloadToken(): string {
  return `dl_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

bidRouter.post("/prepare-download", async (req: Request, res: Response) => {
  try {
    const { type, result, meta, projectInfo, settings } = req.body;
    if (!result) return res.status(400).json({ error: "No bid result" });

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
        buf = await generateBidEstimatePdf(result, meta, projectInfo || {}, settings || DEFAULT_BID_SETTINGS);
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

    const token = makeDownloadToken();
    downloadCache.set(token, { buf, contentType, filename, createdAt: Date.now() });

    res.json({ token, filename });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

bidRouter.get("/download/:token", (req: Request, res: Response) => {
  const entry = downloadCache.get(req.params.token);
  if (!entry) return res.status(404).json({ error: "Download expired or not found. Please generate again." });

  res.setHeader("Content-Type", entry.contentType);
  res.setHeader("Content-Disposition", `attachment; filename="${entry.filename}"`);
  res.send(entry.buf);

  downloadCache.delete(req.params.token);
});
