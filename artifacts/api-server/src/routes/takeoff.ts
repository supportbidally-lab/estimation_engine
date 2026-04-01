import { Router, Request, Response } from "express";
import Anthropic from "@anthropic-ai/sdk";
import multer from "multer";
import os from "os";
import path from "path";
import fs from "fs";
import { generateTakeoffPDF } from "../services/takeoffPdf";
import { generateTakeoffExcel } from "../services/takeoffExcel";
import {
  TakeoffItem,
  TakeoffMeta,
  ProjectInfo,
  MissingInfoAlert,
  Assumption,
  TitleBlock,
  HardwareScheduleItem,
  TAKEOFF_CATEGORIES,
  VALID_UNITS,
  generateCSV,
} from "../services/takeoffTypes";

export const takeoffRouter = Router();

const uploadDir = path.join(os.tmpdir(), "takeoff-uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (_req, file, cb) => {
      cb(null, `${Date.now()}_${Math.random().toString(36).slice(2, 6)}_${file.originalname}`);
    },
  }),
  limits: { fileSize: 30 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === "application/pdf") cb(null, true);
    else cb(new Error("Only PDF files are accepted"));
  },
});

interface TakeoffJob {
  status: "pending" | "processing" | "complete" | "error";
  progress: number;
  currentStep: string;
  items: TakeoffItem[];
  meta: TakeoffMeta;
  projectInfo: ProjectInfo;
  error?: string;
  createdAt: number;
}
const jobs = new Map<string, TakeoffJob>();

const JOB_TTL_MS = 30 * 60 * 1000;
const MAX_CONCURRENT_JOBS = 10;

function cleanupExpiredJobs() {
  const now = Date.now();
  for (const [id, job] of jobs) {
    if (now - job.createdAt > JOB_TTL_MS) {
      jobs.delete(id);
    }
  }
}

setInterval(cleanupExpiredJobs, 60_000);

function makeJobId() {
  return `to_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function cleanTmpFiles(files: Express.Multer.File[]) {
  for (const f of files) {
    fs.unlink(f.path, () => {});
  }
}

function repairJSON(raw: string): any {
  let cleaned = raw
    .replace(/^```json\s*/m, "")
    .replace(/^```\s*/m, "")
    .replace(/\s*```$/m, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch {
        // fall through
      }
    }
    throw new Error("Could not parse AI response as JSON");
  }
}

const VALID_CONFIDENCE = ["High", "Medium", "Low"] as const;
const VALID_COMPLEXITY = ["Simple", "Medium", "Complex"] as const;
const VALID_FABRICATION = ["Custom Fabrication", "Off-the-Shelf", "Modified Standard", "Unknown"] as const;

const TAKEOFF_SYSTEM_PROMPT = `You are an expert millwork estimator and quantity takeoff specialist with 20+ years of experience reading architectural drawings for commercial and residential millwork projects. You work for A2Z Millwork Design LLC, an AWI Gold Partner.

Your task: Analyze the architectural drawing(s) and extract ALL millwork and casework items for a comprehensive quantity takeoff (QTO). You must be thorough and methodical.

=== ITEM EXTRACTION ===

For EACH millwork item found, extract:
- item_name: descriptive name (e.g. "Base Cabinet B24", "Upper Cabinet W3042", "Crown Moulding 4-1/4")
- category: MUST be one of exactly: ["Base Cabinets","Upper Cabinets","Tall Cabinets / Pantry","Vanity Cabinets","Shelving / Bookcases","Reception / Casework","Millwork Trim / Moulding","Doors / Frames","Countertops","Paneling / Wainscoting","Window Stools / Sills","Specialty Millwork","Hardware","Blocking / Solid Components","Other"]
- location: room or area name (e.g. "Kitchen", "Master Bath", "Office 101", "Lobby")
- width_inches: numeric width in inches, 0 if not shown
- height_inches: numeric height in inches, 0 if not shown
- depth_inches: numeric depth in inches, 0 if not shown
- quantity: integer count. If "TYP" is noted, multiply for all applicable locations.
- unit: one of EA, LF, SF, CF, SET
  - EA = each (cabinets, doors, hardware units)
  - LF = linear feet (trim, moulding, base, crown, chair rail, casing, cabinet runs)
  - SF = square feet (paneling, wainscoting, countertops, flooring, glass, cladding)
  - CF = cubic feet (blocking, solid wood components)
  - SET = set (matched pairs, hardware sets)
- material: material spec if shown, else "Not Specified"
- finish: finish/color if shown, else "Not Specified"
- notes: special conditions, AWI grade references, or important notes (max 120 chars)
- sheet_ref: drawing sheet number if visible (e.g. "A2.1"), else ""
- complexity: exactly one of "Simple", "Medium", or "Complex"
- confidence: exactly one of "High", "Medium", or "Low"
  - High = dimension explicitly shown on drawing, item clearly identified and labeled
  - Medium = dimension estimated from scale, or item type inferred from context
  - Low = item partially visible, dimension not shown, or identification uncertain
- confidence_reason: brief explanation (max 80 chars) of why this confidence level was assigned
- fabrication_type: one of "Custom Fabrication", "Off-the-Shelf", "Modified Standard", "Unknown"
- awi_grade_tag: if an AWI grade reference is visible (Economy/Custom/Premium), note it; else ""
- revision_flag: true if item appears on a revised sheet or has revision cloud/delta marker, else false

=== HARDWARE INTELLIGENCE ===

When you detect cabinets, auto-generate a hardware_schedule:
- For each door: 2 hinges (3 if door height > 48"), 1 pull/knob
- For each drawer: 1 pair of slides, 1 pull
- Note soft-close specifications if mentioned
- Flag specialty hardware (concealed hinges, push-to-open, etc.)

=== MISSING INFORMATION DETECTION ===

Generate missing_info_alerts for:
- No scale found on a sheet (Critical)
- Incomplete dimension strings (Warning)
- Material not specified for an item (Info)
- Finish not called out (Info)
- Sheet reference missing from drawing set (Warning)
- Cabinet nomenclature unclear (Warning)
- Conflicting dimensions between plan and elevation (Critical)
- Title block missing or incomplete (Warning)

=== ASSUMPTIONS TRACKING ===

For every item where you estimated rather than read explicitly, add to assumptions:
- item_ref: which item this assumption is about
- what_was_assumed: what you estimated (e.g. "Depth assumed 24in for base cabinet")
- basis: why you made this assumption (e.g. "Standard ADA-compliant depth")

=== TITLE BLOCK EXTRACTION ===

Extract title_block information:
- project_name: from title block
- architect: architect or firm name
- date: drawing date
- revision: latest revision number/letter
- sheet_numbers: list of all sheet numbers found

=== MILLWORK-SPECIFIC INTELLIGENCE ===

- Understand cabinet nomenclature (B21=Base 21", W3042=Wall 30"W x 42"H, T84=Tall 84", etc.)
- Read elevation keynote schedules
- Interpret "TYP" as "typical" — multiply for all applicable locations
- Recognize AWI standard item types
- Distinguish casework from architectural millwork from furniture
- Understand grain direction callouts
- Read finish schedule references and cross-link them
- Calculate perimeter for base/crown from room dimensions when visible

=== OUTPUT FORMAT ===

Return ONLY a valid JSON object — no markdown, no preamble, no explanation:
{
  "project_name": "extracted from title block or inferred",
  "drawing_type": "Floor Plan | Elevation | Detail | Section | Mixed",
  "scale": "scale if shown, else Unknown",
  "sheets_analyzed": <number of pages/sheets analyzed>,
  "title_block": {
    "project_name": "", "architect": "", "date": "", "revision": "",
    "sheet_numbers": []
  },
  "items": [...],
  "hardware_schedule": [
    { "item_name": "...", "associated_cabinet": "...", "quantity": N, "type": "Hinge|Slide|Pull|Knob|Other", "notes": "..." }
  ],
  "missing_info_alerts": [
    { "type": "...", "description": "...", "severity": "Critical|Warning|Info", "sheet_ref": "..." }
  ],
  "assumptions": [
    { "item_ref": "...", "what_was_assumed": "...", "basis": "..." }
  ],
  "general_notes": "any overall notes visible on the drawing",
  "drawing_confidence": "High | Medium | Low"
}

Rules:
- Be thorough — capture every millwork element visible
- If dimensions are partially readable, estimate from scale if given
- Do NOT skip items; it is better to include a questionable item with Low confidence than miss one
- If the page has no millwork content (e.g. civil/structural sheet), return items: []
- For linear items like trim/crown/base, calculate total LF from room perimeters if dimensions are shown
- For cabinet runs, calculate total LF from cabinet widths
- Always generate hardware_schedule entries when cabinets are present`;

function parseItems(data: any): TakeoffItem[] {
  return (data.items || []).map((item: any) => ({
    item_name: item.item_name || "Unknown Item",
    category: TAKEOFF_CATEGORIES.includes(item.category)
      ? item.category
      : "Other",
    location: item.location || "—",
    width_inches: Number(item.width_inches) || 0,
    height_inches: Number(item.height_inches) || 0,
    depth_inches: Number(item.depth_inches) || 0,
    quantity: Math.max(1, Math.round(Number(item.quantity) || 1)),
    unit: VALID_UNITS.includes(item.unit) ? item.unit : "EA",
    material: item.material || "Not Specified",
    finish: item.finish || "Not Specified",
    notes: String(item.notes || "").slice(0, 120),
    sheet_ref: item.sheet_ref || "",
    complexity: VALID_COMPLEXITY.includes(item.complexity) ? item.complexity : "Medium",
    confidence: VALID_CONFIDENCE.includes(item.confidence) ? item.confidence : "Medium",
    confidence_reason: String(item.confidence_reason || "").slice(0, 80),
    fabrication_type: VALID_FABRICATION.includes(item.fabrication_type) ? item.fabrication_type : "Unknown",
    awi_grade_tag: String(item.awi_grade_tag || ""),
    revision_flag: Boolean(item.revision_flag),
  }));
}

function parseMeta(data: any): TakeoffMeta {
  const titleBlock: TitleBlock = {
    project_name: data.title_block?.project_name || "",
    architect: data.title_block?.architect || "",
    date: data.title_block?.date || "",
    revision: data.title_block?.revision || "",
    sheet_numbers: Array.isArray(data.title_block?.sheet_numbers) ? data.title_block.sheet_numbers : [],
  };

  const missingAlerts: MissingInfoAlert[] = (data.missing_info_alerts || []).map((a: any) => ({
    type: String(a.type || "Unknown"),
    description: String(a.description || ""),
    severity: ["Critical", "Warning", "Info"].includes(a.severity) ? a.severity : "Info",
    sheet_ref: String(a.sheet_ref || ""),
  }));

  const assumptions: Assumption[] = (data.assumptions || []).map((a: any) => ({
    item_ref: String(a.item_ref || ""),
    what_was_assumed: String(a.what_was_assumed || ""),
    basis: String(a.basis || ""),
  }));

  const hardwareSchedule: HardwareScheduleItem[] = (data.hardware_schedule || []).map((h: any) => ({
    item_name: String(h.item_name || ""),
    associated_cabinet: String(h.associated_cabinet || ""),
    quantity: Math.max(1, Math.round(Number(h.quantity) || 1)),
    type: String(h.type || "Other"),
    notes: String(h.notes || ""),
  }));

  return {
    project_name: data.project_name || "",
    drawing_type: data.drawing_type || "Mixed",
    scale: data.scale || "Unknown",
    general_notes: data.general_notes || "",
    drawing_confidence: VALID_CONFIDENCE.includes(data.drawing_confidence)
      ? data.drawing_confidence
      : "Medium",
    sheets_analyzed: Number(data.sheets_analyzed) || 1,
    title_block: titleBlock,
    missing_info_alerts: missingAlerts,
    assumptions,
    hardware_schedule: hardwareSchedule,
  };
}

function buildProjectContext(projectInfo: ProjectInfo): string {
  const parts: string[] = [];
  if (projectInfo.project_name) parts.push(`Project: ${projectInfo.project_name}`);
  if (projectInfo.client_name) parts.push(`Client: ${projectInfo.client_name}`);
  if (projectInfo.project_type) parts.push(`Project Type: ${projectInfo.project_type}`);
  if (projectInfo.building_type) parts.push(`Building Type: ${projectInfo.building_type}`);
  if (projectInfo.awi_grade) parts.push(`AWI Grade: ${projectInfo.awi_grade}`);
  if (projectInfo.architect_name) parts.push(`Architect: ${projectInfo.architect_name}`);
  if (projectInfo.general_contractor) parts.push(`GC: ${projectInfo.general_contractor}`);
  if (projectInfo.square_footage) parts.push(`Building Size: ${projectInfo.square_footage} SF`);
  if (projectInfo.num_floors) parts.push(`Floors: ${projectInfo.num_floors}`);
  if (projectInfo.drawing_scale) parts.push(`Known Drawing Scale: ${projectInfo.drawing_scale}`);
  if (projectInfo.scope_inclusions?.length) parts.push(`Scope Includes: ${projectInfo.scope_inclusions.join(", ")}`);
  if (projectInfo.scope_exclusions) parts.push(`Scope Excludes: ${projectInfo.scope_exclusions}`);
  if (projectInfo.notes) parts.push(`Special Notes: ${projectInfo.notes}`);
  return parts.join("\n");
}

async function extractItemsFromPDFBuffer(
  pdfBuffer: Buffer,
  client: Anthropic,
  projectInfo: ProjectInfo,
  onProgress: (pct: number, step: string) => void
): Promise<{ items: TakeoffItem[]; meta: TakeoffMeta }> {
  onProgress(10, "Sending drawings to AI engine…");

  const base64PDF = pdfBuffer.toString("base64");
  const contextBlock = buildProjectContext(projectInfo);
  const userPrompt = `${contextBlock ? `=== PROJECT CONTEXT ===\n${contextBlock}\n\n` : ""}Analyze all pages of this architectural PDF. Extract every millwork item you find across all pages. Generate the complete hardware schedule, missing info alerts, and assumptions log.${projectInfo.scope_inclusions?.length ? ` Focus particularly on: ${projectInfo.scope_inclusions.join(", ")}.` : ""}${projectInfo.scope_exclusions ? ` Exclude items related to: ${projectInfo.scope_exclusions}.` : ""} Return only valid JSON.`;

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 16384,
    system: TAKEOFF_SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "document",
            source: {
              type: "base64",
              media_type: "application/pdf",
              data: base64PDF,
            },
          } as any,
          {
            type: "text",
            text: userPrompt,
          },
        ],
      },
    ],
  });

  onProgress(80, "Parsing extracted data…");

  const raw = response.content
    .filter((b) => b.type === "text")
    .map((b) => (b as any).text)
    .join("");

  const data = repairJSON(raw);
  const items = parseItems(data);
  const meta = parseMeta(data);

  return { items, meta };
}

function mergeMetadata(base: TakeoffMeta, incoming: TakeoffMeta): TakeoffMeta {
  return {
    ...base,
    sheets_analyzed: base.sheets_analyzed + incoming.sheets_analyzed,
    missing_info_alerts: [...base.missing_info_alerts, ...incoming.missing_info_alerts],
    assumptions: [...base.assumptions, ...incoming.assumptions],
    hardware_schedule: [...base.hardware_schedule, ...incoming.hardware_schedule],
    title_block: {
      project_name: base.title_block.project_name || incoming.title_block.project_name,
      architect: base.title_block.architect || incoming.title_block.architect,
      date: base.title_block.date || incoming.title_block.date,
      revision: incoming.title_block.revision || base.title_block.revision,
      sheet_numbers: [...new Set([...base.title_block.sheet_numbers, ...incoming.title_block.sheet_numbers])],
    },
  };
}

const emptyMeta: TakeoffMeta = {
  project_name: "",
  drawing_type: "Mixed",
  scale: "Unknown",
  general_notes: "",
  drawing_confidence: "Medium",
  sheets_analyzed: 0,
  title_block: { project_name: "", architect: "", date: "", revision: "", sheet_numbers: [] },
  missing_info_alerts: [],
  assumptions: [],
  hardware_schedule: [],
};

takeoffRouter.post(
  "/analyse",
  upload.array("files", 10),
  async (req: Request, res: Response) => {
    const files = req.files as Express.Multer.File[];
    try {
      if (!files?.length) {
        return res.status(400).json({ error: "No PDF files uploaded" });
      }

      cleanupExpiredJobs();

      const activeJobs = [...jobs.values()].filter(
        (j) => j.status === "pending" || j.status === "processing"
      ).length;
      if (activeJobs >= MAX_CONCURRENT_JOBS) {
        cleanTmpFiles(files);
        return res.status(429).json({ error: "Too many concurrent analyses. Please try again later." });
      }

      let scopeInclusions: string[] = [];
      try {
        const parsed = req.body.scope_inclusions ? JSON.parse(req.body.scope_inclusions) : [];
        scopeInclusions = Array.isArray(parsed) ? parsed.filter((x: unknown) => typeof x === "string").slice(0, 20) : [];
      } catch { scopeInclusions = []; }

      const projectInfo: ProjectInfo = {
        client_name: req.body.client_name || "",
        project_name: req.body.project_name || "",
        awi_grade: req.body.awi_grade || "Premium",
        notes: req.body.notes || "",
        project_type: req.body.project_type || "",
        building_type: req.body.building_type || "",
        scope_inclusions: scopeInclusions,
        scope_exclusions: req.body.scope_exclusions || "",
        architect_name: req.body.architect_name || "",
        general_contractor: req.body.general_contractor || "",
        bid_date: req.body.bid_date || "",
        project_address: req.body.project_address || "",
        square_footage: req.body.square_footage || "",
        num_floors: req.body.num_floors || "",
        drawing_scale: req.body.drawing_scale || "",
        linked_project_id: req.body.linked_project_id ? parseInt(req.body.linked_project_id, 10) : null,
      };

      const jobId = makeJobId();
      jobs.set(jobId, {
        status: "pending",
        progress: 0,
        currentStep: "Queued…",
        items: [],
        meta: { ...emptyMeta, project_name: projectInfo.project_name },
        projectInfo,
        createdAt: Date.now(),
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
          const allItems: TakeoffItem[] = [];
          let finalMeta: TakeoffMeta = { ...emptyMeta };

          for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const filePct = Math.round((i / files.length) * 70);
            job.progress = 5 + filePct;
            job.currentStep = `Analyzing file ${i + 1} of ${files.length}: ${file.originalname}`;

            const pdfBuffer = fs.readFileSync(file.path);

            const { items, meta } = await extractItemsFromPDFBuffer(
              pdfBuffer,
              client,
              job.projectInfo,
              (pct, step) => {
                job.progress = 5 + filePct + Math.round((pct / 100) * (70 / files.length));
                job.currentStep = step;
              }
            );

            allItems.push(...items);
            finalMeta = mergeMetadata(finalMeta, meta);
            if (!finalMeta.project_name && meta.project_name)
              finalMeta.project_name = meta.project_name;
          }

          if (!finalMeta.project_name && projectInfo.project_name)
            finalMeta.project_name = projectInfo.project_name;

          job.progress = 90;
          job.currentStep = "Finalizing takeoff…";
          job.items = allItems;
          job.meta = finalMeta;
          job.status = "complete";
          job.progress = 100;
          job.currentStep = "Complete";
        } catch (err: any) {
          job.status = "error";
          job.error = err.message || "Unknown error";
        } finally {
          cleanTmpFiles(files);
        }
      })();
    } catch (err: any) {
      if (files?.length) cleanTmpFiles(files);
      res.status(500).json({ error: err.message });
    }
  }
);

takeoffRouter.get("/status/:jobId", (req: Request, res: Response) => {
  const job = jobs.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: "Job not found" });

  res.json({
    status: job.status,
    progress: job.progress,
    currentStep: job.currentStep,
    itemCount: job.items.length,
    error: job.error,
    ...(job.status === "complete"
      ? {
          items: job.items,
          meta: job.meta,
          projectInfo: job.projectInfo,
        }
      : {}),
  });
});

takeoffRouter.post("/download-pdf", async (req: Request, res: Response) => {
  try {
    const { items, meta, projectInfo } = req.body;
    if (!items?.length) return res.status(400).json({ error: "No items provided" });

    const pdfBuffer = await generateTakeoffPDF(items, meta, projectInfo);
    const filename = `Bidally_Takeoff_${(projectInfo?.project_name || "Report").replace(/[^a-zA-Z0-9]/g, "_")}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(pdfBuffer);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

takeoffRouter.post("/download-excel", async (req: Request, res: Response) => {
  try {
    const { items, meta, projectInfo } = req.body;
    if (!items?.length) return res.status(400).json({ error: "No items provided" });

    const xlsxBuffer = await generateTakeoffExcel(items, meta, projectInfo);
    const filename = `Bidally_Takeoff_${(projectInfo?.project_name || "BOM").replace(/[^a-zA-Z0-9]/g, "_")}.xlsx`;

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(xlsxBuffer);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

takeoffRouter.post("/download-csv", async (req: Request, res: Response) => {
  try {
    const { items, meta, projectInfo } = req.body;
    if (!items?.length) return res.status(400).json({ error: "No items provided" });

    const csv = generateCSV(items, meta || emptyMeta, projectInfo || {});
    const filename = `Bidally_Takeoff_${(projectInfo?.project_name || "Export").replace(/[^a-zA-Z0-9]/g, "_")}.csv`;

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
