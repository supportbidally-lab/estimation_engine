import { Router, type Request, type Response } from "express";
import multer from "multer";
import fs from "fs";
import os from "os";
import path from "path";
import Anthropic from "@anthropic-ai/sdk";
import {
  RFI_SCOPE_CATEGORIES,
  type RfiItem,
  type RfiMeta,
  type RfiResult,
  type RfiPriority,
  type RfiDirectedTo,
  type RfiIssueType,
} from "../services/rfiTypes";

export const rfiRouter = Router();

const tmpDir = path.join(os.tmpdir(), "rfi-uploads");
if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });

const upload = multer({ dest: tmpDir, limits: { fileSize: 50 * 1024 * 1024 } });

const MAX_CONCURRENT = 3;

interface RfiJob {
  status: "pending" | "processing" | "complete" | "error";
  progress: number;
  currentStep: string;
  result: RfiResult | null;
  error: string;
  createdAt: number;
  projectInfo: Record<string, string>;
}

const jobs = new Map<string, RfiJob>();

setInterval(() => {
  const now = Date.now();
  for (const [id, job] of jobs) {
    if (now - job.createdAt > 30 * 60 * 1000) jobs.delete(id);
  }
}, 60_000);

function makeJobId(): string {
  return `rfi_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function cleanTmpFiles(files: Express.Multer.File[]) {
  for (const f of files) {
    try { fs.unlinkSync(f.path); } catch {}
  }
}

const VALID_PRIORITIES: RfiPriority[] = ["Critical", "High", "Medium", "Low"];
const VALID_DIRECTED_TO: RfiDirectedTo[] = ["Architect", "General Contractor", "Engineer", "Owner", "Design Team"];
const VALID_ISSUE_TYPES: RfiIssueType[] = [
  "Missing View / Detail", "Dimension Conflict", "Material / Finish Unspecified",
  "Scope Ambiguity", "Coordination Gap", "Code / Compliance",
  "Hardware / Accessory", "Structural / Blocking", "MEP Conflict",
  "Specification vs Drawing", "Missing Information",
];

const RFI_SYSTEM_PROMPT = `You are a senior millwork estimator and project coordinator at A2Z Millwork Design LLC (AWI Gold Partner).
Your job is to perform a thorough review of architectural drawing sets and generate a professional RFI (Request for Information) log.

=== CORE OBJECTIVE ===

Analyze each sheet of the uploaded PDF drawings and identify REAL, ACTIONABLE issues that would cause problems during estimation, fabrication, or installation. Focus on issues that a millwork subcontractor would genuinely need answered before bidding or building.

=== WHAT TO FLAG (generate RFIs for these) ===

1. MISSING VIEWS / DETAILS:
   - Millwork item shown on plan but NO corresponding elevation exists
   - Elevation references a detail number that doesn't exist in the set
   - Cabinet shown but no section/detail for custom features (curved, angled, waterfall edge)
   - Paneling/wainscoting on plan with no height, material, or profile detail
   - Reception desk shown but no plan-view detail with dimensions

2. DIMENSION CONFLICTS:
   - Plan dimensions don't match elevation dimensions for same item
   - Cabinet width on plan vs elevation differ
   - Room dimension doesn't accommodate millwork shown
   - Countertop overhang not dimensioned
   - Scribe conditions at walls not called out

3. MATERIAL / FINISH GAPS:
   - No finish schedule reference for a millwork item
   - Keynote references a material not listed in finish schedule
   - "Match existing" without sample specification
   - Veneer species, cut (plain/quarter/rift), grade not specified
   - Laminate manufacturer and color code missing
   - Solid surface brand/color not specified

4. SCOPE AMBIGUITY:
   - Items marked "by others" but no clarification of which trade
   - "Furnish and install" vs "furnish only" not clear
   - Millwork vs furniture boundary unclear (built-in desk vs freestanding)
   - Hardware allowance referenced but not detailed
   - "TYP" condition without clear count of occurrences

5. COORDINATION GAPS:
   - Electrical outlet locations conflicting with millwork backing
   - Plumbing rough-in locations not coordinated with sink base
   - HVAC diffuser location conflicts with upper cabinets
   - Fire sprinkler head spacing vs tall cabinet placement
   - ADA clearance at vanities/counters not verified

6. SPECIFICATION vs DRAWING CONFLICTS:
   - Specification calls for one material, drawing shows different
   - AWI grade in specs doesn't match drawing callout
   - Hardware specs reference different manufacturer than schedule

7. STRUCTURAL / BLOCKING:
   - Wall-hung cabinets without blocking callout
   - Heavy countertop overhangs without structural support detail
   - Tall/pantry cabinets without anti-tip specification

=== WHAT NOT TO FLAG (avoid these — they create noise) ===

- Generic "please confirm" questions with no specific issue
- Obvious standard practices (e.g. "confirm cabinet boxes are plywood" when spec says so)
- Items clearly marked NIC/excluded from millwork scope
- Questions about other trades' work that doesn't affect millwork
- Aesthetic preferences that don't affect fabrication
- Standard tolerances within AWI standards
- Questions answerable from information already in the drawing set
- Repetitive RFIs for the same issue across identical conditions (consolidate with "TYP" note instead)

=== DIRECTED TO ===

For each RFI, specify WHO should answer it and WHY:
- "Architect" — design intent, material selections, finish specifications, missing details, aesthetic decisions
- "General Contractor" — coordination, scheduling, blocking responsibility, site conditions, trade boundaries
- "Engineer" — structural support, load calculations, seismic requirements
- "Owner" — budget decisions, material substitutions, scope additions/deletions
- "Design Team" — when Architect AND Interior Designer need to coordinate (e.g. finish selections)

=== SCOPE CATEGORIES ===

Assign each RFI to exactly one of these millwork scope categories:
Base Cabinets, Upper Cabinets, Tall / Pantry Cabinets, Vanity Cabinets,
Countertops, Millwork Trim / Moulding, Paneling / Wainscoting,
Reception / Custom Casework, Shelving / Bookcases, Doors / Frames,
Specialty Millwork, Hardware, General / Cross-Discipline

=== PRIORITY RULES ===

- "Critical" = Cannot bid without this answer; blocks estimation entirely (missing dimensions, unknown materials for primary scope)
- "High" = Significant cost/schedule impact; affects fabrication approach (unclear details, coordination issues)
- "Medium" = Needs resolution before shop drawings; won't block initial estimate (finish clarifications, hardware details)
- "Low" = Nice to know; can proceed with reasonable assumption (minor clarifications, preferences)

=== OUTPUT FORMAT ===

Return ONLY valid JSON:
{
  "project_name": "",
  "architect": "",
  "date": "",
  "sheets_reviewed": ["A1.01", "A1.02"],
  "rfis": [
    {
      "id": "RFI-001",
      "scope_category": "one of the 13 scope categories above",
      "issue_type": "Missing View / Detail|Dimension Conflict|Material / Finish Unspecified|Scope Ambiguity|Coordination Gap|Code / Compliance|Hardware / Accessory|Structural / Blocking|MEP Conflict|Specification vs Drawing|Missing Information",
      "subject": "concise RFI subject line (e.g. 'Missing elevation for reception desk at Lobby')",
      "description": "detailed description of the issue found in the drawings",
      "suggested_question": "the exact RFI question to ask, professionally worded and specific",
      "directed_to": "Architect|General Contractor|Engineer|Owner|Design Team",
      "why_directed_to": "brief explanation of why this party should answer (e.g. 'Design intent question — architect specified material but not profile')",
      "priority": "Critical|High|Medium|Low",
      "impact_if_unresolved": "what happens if this isn't answered (e.g. 'Cannot determine countertop edge profile — affects material waste calculation and cost')",
      "sheet_ref": "exact sheet number (e.g. A3.02)",
      "detail_ref": "detail/callout number if applicable",
      "location": "room name / area (e.g. 'Break Room 204')",
      "related_spec_section": "if applicable (e.g. 'Section 06 4100 — Architectural Woodwork')"
    }
  ]
}`;

function repairJSON(raw: string): any {
  let s = raw.trim().replace(/```json/g, "").replace(/```/g, "").trim();
  if (!s.startsWith("{")) {
    const idx = s.indexOf("{");
    if (idx >= 0) s = s.slice(idx);
  }
  const lastBrace = s.lastIndexOf("}");
  if (lastBrace > 0 && lastBrace < s.length - 1) {
    s = s.slice(0, lastBrace + 1);
  }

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

function parseRfiItems(data: any): RfiItem[] {
  return (data.rfis || []).map((item: any, idx: number) => ({
    id: item.id || `RFI-${String(idx + 1).padStart(3, "0")}`,
    scope_category: RFI_SCOPE_CATEGORIES.includes(item.scope_category) ? item.scope_category : "General / Cross-Discipline",
    issue_type: VALID_ISSUE_TYPES.includes(item.issue_type) ? item.issue_type : "Missing Information",
    subject: String(item.subject || "").slice(0, 200),
    description: String(item.description || "").slice(0, 500),
    suggested_question: String(item.suggested_question || "").slice(0, 500),
    directed_to: VALID_DIRECTED_TO.includes(item.directed_to) ? item.directed_to : "Architect",
    why_directed_to: String(item.why_directed_to || "").slice(0, 200),
    priority: VALID_PRIORITIES.includes(item.priority) ? item.priority : "Medium",
    impact_if_unresolved: String(item.impact_if_unresolved || "").slice(0, 300),
    sheet_ref: String(item.sheet_ref || "").slice(0, 30),
    detail_ref: String(item.detail_ref || "").slice(0, 30),
    location: String(item.location || "").slice(0, 100),
    related_spec_section: String(item.related_spec_section || "").slice(0, 100),
  }));
}

function buildMeta(data: any, items: RfiItem[]): RfiMeta {
  const byScope: Record<string, number> = {};
  const byDirectedTo: Record<string, number> = {};
  for (const item of items) {
    byScope[item.scope_category] = (byScope[item.scope_category] || 0) + 1;
    byDirectedTo[item.directed_to] = (byDirectedTo[item.directed_to] || 0) + 1;
  }
  return {
    project_name: data.project_name || "",
    architect: data.architect || "",
    date: data.date || "",
    total_rfis: items.length,
    critical_count: items.filter(i => i.priority === "Critical").length,
    high_count: items.filter(i => i.priority === "High").length,
    medium_count: items.filter(i => i.priority === "Medium").length,
    low_count: items.filter(i => i.priority === "Low").length,
    by_scope: byScope,
    by_directed_to: byDirectedTo,
    sheets_reviewed: Array.isArray(data.sheets_reviewed) ? data.sheets_reviewed.map(String) : [],
  };
}

async function extractRfis(
  pdfBuffer: Buffer,
  client: Anthropic,
  projectContext: string,
  onProgress: (pct: number, step: string) => void
): Promise<RfiResult> {
  onProgress(10, "Sending drawings to AI engine...");

  const base64PDF = pdfBuffer.toString("base64");
  const userPrompt = `${projectContext ? `=== PROJECT CONTEXT ===\n${projectContext}\n\n` : ""}Perform a thorough review of all pages in this architectural PDF. For every genuine issue that would affect millwork estimation, fabrication, or installation, generate a specific RFI. Categorize each RFI by scope of work, specify who to direct it to and why, and provide the exact question to ask. Avoid generic or irrelevant RFIs. Return only valid JSON.`;

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 16384,
    system: RFI_SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "document",
            source: { type: "base64", media_type: "application/pdf", data: base64PDF },
          } as any,
          { type: "text", text: userPrompt },
        ],
      },
    ],
  });

  onProgress(80, "Parsing RFI data...");

  const raw = response.content.filter(b => b.type === "text").map(b => (b as any).text).join("");
  const data = repairJSON(raw);
  const items = parseRfiItems(data);
  const meta = buildMeta(data, items);

  return { items, meta };
}

function mergeResults(base: RfiResult, incoming: RfiResult): RfiResult {
  const items = [...base.items, ...incoming.items];
  const byScope: Record<string, number> = {};
  const byDirectedTo: Record<string, number> = {};
  for (const item of items) {
    byScope[item.scope_category] = (byScope[item.scope_category] || 0) + 1;
    byDirectedTo[item.directed_to] = (byDirectedTo[item.directed_to] || 0) + 1;
  }
  return {
    items,
    meta: {
      project_name: base.meta.project_name || incoming.meta.project_name,
      architect: base.meta.architect || incoming.meta.architect,
      date: base.meta.date || incoming.meta.date,
      total_rfis: items.length,
      critical_count: items.filter(i => i.priority === "Critical").length,
      high_count: items.filter(i => i.priority === "High").length,
      medium_count: items.filter(i => i.priority === "Medium").length,
      low_count: items.filter(i => i.priority === "Low").length,
      by_scope: byScope,
      by_directed_to: byDirectedTo,
      sheets_reviewed: [...new Set([...base.meta.sheets_reviewed, ...incoming.meta.sheets_reviewed])],
    },
  };
}

const emptyResult: RfiResult = {
  items: [],
  meta: {
    project_name: "", architect: "", date: "",
    total_rfis: 0, critical_count: 0, high_count: 0, medium_count: 0, low_count: 0,
    by_scope: {}, by_directed_to: {}, sheets_reviewed: [],
  },
};

rfiRouter.post(
  "/analyse",
  upload.array("files", 10),
  async (req: Request, res: Response) => {
    const files = req.files as Express.Multer.File[];
    try {
      if (!files?.length) {
        return res.status(400).json({ error: "No PDF files uploaded" });
      }

      const activeJobs = [...jobs.values()].filter(j => j.status === "pending" || j.status === "processing").length;
      if (activeJobs >= MAX_CONCURRENT) {
        cleanTmpFiles(files);
        return res.status(429).json({ error: "Too many concurrent analyses. Please try again later." });
      }

      const projectInfo: Record<string, string> = {
        project_name: req.body.project_name || "",
        client_name: req.body.client_name || "",
        awi_grade: req.body.awi_grade || "",
        project_type: req.body.project_type || "",
        building_type: req.body.building_type || "",
        architect_name: req.body.architect_name || "",
        general_contractor: req.body.general_contractor || "",
        bid_date: req.body.bid_date || "",
        project_address: req.body.project_address || "",
        square_footage: req.body.square_footage || "",
        num_floors: req.body.num_floors || "",
        drawing_scale: req.body.drawing_scale || "",
        scope_exclusions: req.body.scope_exclusions || "",
        notes: req.body.notes || "",
      };

      let scopeInclusions: string[] = [];
      try {
        const raw = req.body.scope_inclusions;
        if (raw) scopeInclusions = JSON.parse(raw);
      } catch {}

      const contextParts: string[] = [];
      if (projectInfo.project_name) contextParts.push(`Project: ${projectInfo.project_name}`);
      if (projectInfo.client_name) contextParts.push(`Client: ${projectInfo.client_name}`);
      if (projectInfo.project_type) contextParts.push(`Project Type: ${projectInfo.project_type}`);
      if (projectInfo.building_type) contextParts.push(`Building Type: ${projectInfo.building_type}`);
      if (projectInfo.awi_grade && projectInfo.awi_grade !== "None") contextParts.push(`AWI Grade: ${projectInfo.awi_grade}`);
      if (projectInfo.architect_name) contextParts.push(`Architect: ${projectInfo.architect_name}`);
      if (projectInfo.general_contractor) contextParts.push(`General Contractor: ${projectInfo.general_contractor}`);
      if (projectInfo.square_footage) contextParts.push(`Square Footage: ${projectInfo.square_footage}`);
      if (projectInfo.num_floors) contextParts.push(`Number of Floors: ${projectInfo.num_floors}`);
      if (scopeInclusions.length > 0) contextParts.push(`Scope Inclusions: ${scopeInclusions.join(", ")}`);
      if (projectInfo.scope_exclusions) contextParts.push(`Scope Exclusions: ${projectInfo.scope_exclusions}`);
      if (projectInfo.notes) contextParts.push(`Notes: ${projectInfo.notes}`);
      const projectContext = contextParts.join("\n");

      const jobId = makeJobId();
      jobs.set(jobId, {
        status: "pending", progress: 0, currentStep: "Queued...",
        result: null, error: "", createdAt: Date.now(), projectInfo,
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

          let finalResult: RfiResult = { ...emptyResult };

          for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const filePct = Math.round((i / files.length) * 70);
            job.progress = 5 + filePct;
            job.currentStep = `Reviewing file ${i + 1} of ${files.length}: ${file.originalname}`;

            const pdfBuffer = fs.readFileSync(file.path);
            const result = await extractRfis(pdfBuffer, client, projectContext, (pct, step) => {
              job.progress = 5 + filePct + Math.round((pct / 100) * (70 / files.length));
              job.currentStep = step;
            });

            finalResult = i === 0 ? result : mergeResults(finalResult, result);
          }

          let idCounter = 1;
          finalResult.items = finalResult.items.map(item => ({
            ...item,
            id: `RFI-${String(idCounter++).padStart(3, "0")}`,
          }));

          finalResult.meta.total_rfis = finalResult.items.length;
          finalResult.meta.critical_count = finalResult.items.filter(i => i.priority === "Critical").length;
          finalResult.meta.high_count = finalResult.items.filter(i => i.priority === "High").length;
          finalResult.meta.medium_count = finalResult.items.filter(i => i.priority === "Medium").length;
          finalResult.meta.low_count = finalResult.items.filter(i => i.priority === "Low").length;

          job.progress = 95;
          job.currentStep = "Finalizing RFI log...";

          job.result = finalResult;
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

rfiRouter.get("/status/:jobId", (req: Request, res: Response) => {
  const job = jobs.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: "Job not found" });

  res.json({
    status: job.status,
    progress: job.progress,
    currentStep: job.currentStep,
    items: job.status === "complete" ? job.result?.items : undefined,
    meta: job.status === "complete" ? job.result?.meta : undefined,
    error: job.error || undefined,
  });
});

rfiRouter.post("/download-pdf", async (req: Request, res: Response) => {
  try {
    const { items, meta, projectInfo } = req.body;
    if (!items?.length) return res.status(400).json({ error: "No RFI items" });

    const { generateRfiPdf } = await import("../services/rfiPdf");
    const pdfBuffer = await generateRfiPdf(items, meta, projectInfo || {});

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="RFI_Log_${(projectInfo?.project_name || "Project").replace(/[^a-zA-Z0-9]/g, "_")}.pdf"`);
    res.send(pdfBuffer);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

rfiRouter.post("/download-excel", async (req: Request, res: Response) => {
  try {
    const { items, meta, projectInfo } = req.body;
    if (!items?.length) return res.status(400).json({ error: "No RFI items" });

    const { generateRfiExcel } = await import("../services/rfiExcel");
    const buffer = await generateRfiExcel(items, meta, projectInfo || {});

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="RFI_Log_${(projectInfo?.project_name || "Project").replace(/[^a-zA-Z0-9]/g, "_")}.xlsx"`);
    res.send(buffer);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
