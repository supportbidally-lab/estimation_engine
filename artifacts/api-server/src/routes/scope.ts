import { Router, type Request, type Response } from "express";
import multer from "multer";
import fs from "fs";
import os from "os";
import path from "path";
import Anthropic from "@anthropic-ai/sdk";
import { buildTrainingContext, tryGetUserId } from "../services/trainingContext";
import {
  SCOPE_CATEGORIES,
  CATEGORY_COLORS,
  type ScopeItem,
  type ScopeMeta,
  type ScopeConflict,
  type ClarificationItem,
  type SheetInfo,
  type ScopeResult,
  type InclusionStatus,
} from "../services/scopeTypes";
import { registerService, enqueueJob, getJobStatus } from "../services/jobQueue";

export const scopeRouter = Router();

const tmpDir = path.join(os.tmpdir(), "scope-uploads");
if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });

const upload = multer({ dest: tmpDir, limits: { fileSize: 50 * 1024 * 1024 } });

function cleanTmpFiles(files: Express.Multer.File[]) {
  for (const f of files) {
    try { fs.unlinkSync(f.path); } catch {}
  }
}

const SCOPE_SYSTEM_PROMPT = `You are a senior millwork scope analyst at A2Z Millwork Design LLC (AWI Gold Partner).
Your job is to analyze architectural PDF drawings and produce a comprehensive scope of work.

=== EXTRACTION RULES ===

For each millwork item on every sheet:
1. Identify and categorize using EXACTLY these categories:
   Base Cabinets, Upper Cabinets, Tall / Pantry Cabinets, Vanity Cabinets,
   Countertops, Millwork Trim / Moulding, Paneling / Wainscoting,
   Reception / Custom Casework, Shelving / Bookcases, Doors / Frames,
   Specialty Millwork, Hardware

2. Determine inclusion status:
   - "included" = clearly part of millwork scope
   - "excluded" = marked NIC, by owner, or explicitly excluded
   - "by_others" = OFCI, OFOI, GC-supplied, or another trade's responsibility
   - "needs_clarification" = ambiguous, unclear scope boundary, or missing info

3. Provide detailed scope description in plain English (e.g. "72-inch base cabinet run with sink cutout, 3 doors, 2 drawers, maple veneer")

4. Cross-reference plan sheets to elevation sheets when possible

=== CONFLICT DETECTION ===

Flag conflicts:
- Item on plan but no elevation reference found
- Dimension mismatch between plan and elevation
- Scope overlap with other trades
- Duplicate items across sheets
- Missing material/finish specs

=== CLARIFICATION ITEMS ===

Generate RFI-ready clarification questions for items needing architect input.
Each clarification should reference the exact sheet and detail number.

=== MILLWORK INTELLIGENCE ===

- Understand cabinet nomenclature (B21, W3042, T84, VB36)
- Recognize "TYP" multiplied across conditions
- Read keynote and finish schedules
- Distinguish millwork from furniture (FF&E excluded)
- Identify wet area conditions (flag moisture resistant spec)
- Read AWI grade callouts
- Recognize "by others", "NIC", "OFCI", "OFOI" notations

=== OUTPUT FORMAT ===

Return ONLY valid JSON:
{
  "project_name": "",
  "architect": "",
  "date": "",
  "revision": "",
  "sheets": [
    { "sheet_number": "", "sheet_title": "", "has_millwork": true/false, "drawing_type": "Floor Plan|Elevation|Detail|Section|Schedule|Other" }
  ],
  "items": [
    {
      "id": "SOW-001",
      "item_name": "",
      "category": "one of the 12 categories above",
      "location_room": "room name and number",
      "location_level": "level/floor",
      "description": "detailed plain English scope description",
      "material": "",
      "finish": "",
      "awi_grade": "",
      "quantity": 1,
      "unit": "EA|LF|SF|LS|SET",
      "sheet_ref_plan": "plan sheet reference",
      "sheet_ref_elevation": "elevation sheet reference",
      "inclusion_status": "included|excluded|by_others|needs_clarification",
      "notes": "",
      "special_conditions": ""
    }
  ],
  "conflicts": [
    { "type": "", "description": "", "severity": "Critical|Warning|Info", "sheet_ref": "", "item_refs": [] }
  ],
  "clarifications": [
    { "id": "CLR-001", "question": "", "context": "", "sheet_ref": "", "item_ref": "", "priority": "High|Medium|Low" }
  ]
}`;

const VALID_INCLUSION: InclusionStatus[] = ["included", "excluded", "by_others", "needs_clarification"];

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

function parseItems(data: any): ScopeItem[] {
  return (data.items || []).map((item: any, idx: number) => ({
    id: item.id || `SOW-${String(idx + 1).padStart(3, "0")}`,
    item_name: item.item_name || "Unknown Item",
    category: SCOPE_CATEGORIES.includes(item.category) ? item.category : "Specialty Millwork",
    location_room: item.location_room || "—",
    location_level: item.location_level || "Level 1",
    description: String(item.description || "").slice(0, 300),
    material: item.material || "Not Specified",
    finish: item.finish || "Not Specified",
    awi_grade: item.awi_grade || "",
    quantity: Math.max(1, Math.round(Number(item.quantity) || 1)),
    unit: ["EA", "LF", "SF", "LS", "SET"].includes(item.unit) ? item.unit : "EA",
    sheet_ref_plan: item.sheet_ref_plan || "",
    sheet_ref_elevation: item.sheet_ref_elevation || "",
    inclusion_status: VALID_INCLUSION.includes(item.inclusion_status) ? item.inclusion_status : "included",
    notes: String(item.notes || "").slice(0, 200),
    special_conditions: String(item.special_conditions || "").slice(0, 200),
  }));
}

function parseMeta(data: any, items: ScopeItem[]): ScopeMeta {
  const sheets: SheetInfo[] = (data.sheets || []).map((s: any) => ({
    sheet_number: String(s.sheet_number || ""),
    sheet_title: String(s.sheet_title || ""),
    has_millwork: Boolean(s.has_millwork),
    drawing_type: String(s.drawing_type || "Other"),
  }));

  const conflicts: ScopeConflict[] = (data.conflicts || []).map((c: any) => ({
    type: String(c.type || ""),
    description: String(c.description || ""),
    severity: ["Critical", "Warning", "Info"].includes(c.severity) ? c.severity : "Info",
    sheet_ref: String(c.sheet_ref || ""),
    item_refs: Array.isArray(c.item_refs) ? c.item_refs.map(String) : [],
  }));

  const clarifications: ClarificationItem[] = (data.clarifications || []).map((c: any, i: number) => ({
    id: c.id || `CLR-${String(i + 1).padStart(3, "0")}`,
    question: String(c.question || ""),
    context: String(c.context || ""),
    sheet_ref: String(c.sheet_ref || ""),
    item_ref: String(c.item_ref || ""),
    priority: ["High", "Medium", "Low"].includes(c.priority) ? c.priority : "Medium",
  }));

  return {
    project_name: data.project_name || "",
    architect: data.architect || "",
    date: data.date || "",
    revision: data.revision || "",
    total_items: items.length,
    included_count: items.filter(i => i.inclusion_status === "included").length,
    excluded_count: items.filter(i => i.inclusion_status === "excluded" || i.inclusion_status === "by_others").length,
    clarification_count: items.filter(i => i.inclusion_status === "needs_clarification").length,
    sheets,
    conflicts,
    clarifications,
  };
}

async function extractScope(
  pdfBase64: string,
  client: Anthropic,
  projectContext: string,
  onProgress: (pct: number, step: string) => void
): Promise<ScopeResult> {
  onProgress(10, "Sending drawings to AI engine...");

  const userPrompt = `${projectContext ? `=== PROJECT CONTEXT ===\n${projectContext}\n\n` : ""}Analyze all pages of this architectural PDF. Extract every millwork item with category, inclusion status, and detailed scope descriptions. Detect conflicts and generate clarification items. Return only valid JSON.`;

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 16384,
    system: SCOPE_SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "document",
            source: { type: "base64", media_type: "application/pdf", data: pdfBase64 },
          } as any,
          { type: "text", text: userPrompt },
        ],
      },
    ],
  });

  onProgress(80, "Parsing scope data...");

  const raw = response.content.filter(b => b.type === "text").map(b => (b as any).text).join("");
  const data = repairJSON(raw);
  const items = parseItems(data);
  const meta = parseMeta(data, items);

  return { items, meta };
}

function mergeResults(base: ScopeResult, incoming: ScopeResult): ScopeResult {
  const items = [...base.items, ...incoming.items];
  return {
    items,
    meta: {
      project_name: base.meta.project_name || incoming.meta.project_name,
      architect: base.meta.architect || incoming.meta.architect,
      date: base.meta.date || incoming.meta.date,
      revision: incoming.meta.revision || base.meta.revision,
      total_items: items.length,
      included_count: items.filter(i => i.inclusion_status === "included").length,
      excluded_count: items.filter(i => i.inclusion_status === "excluded" || i.inclusion_status === "by_others").length,
      clarification_count: items.filter(i => i.inclusion_status === "needs_clarification").length,
      sheets: [...base.meta.sheets, ...incoming.meta.sheets],
      conflicts: [...base.meta.conflicts, ...incoming.meta.conflicts],
      clarifications: [...base.meta.clarifications, ...incoming.meta.clarifications],
    },
  };
}

const emptyResult: ScopeResult = {
  items: [],
  meta: {
    project_name: "", architect: "", date: "", revision: "",
    total_items: 0, included_count: 0, excluded_count: 0, clarification_count: 0,
    sheets: [], conflicts: [], clarifications: [],
  },
};

registerService({
  serviceType: "scope-analyse",
  maxConcurrent: 15,
  workerFn: async (jobId, inputMeta, updateProgress) => {
    const { pdfBase64List, projectContext } = inputMeta;

    const client = new Anthropic({
      baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
      apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
    });

    let finalResult: ScopeResult = { ...emptyResult };

    for (let i = 0; i < pdfBase64List.length; i++) {
      const filePct = Math.round((i / pdfBase64List.length) * 70);
      await updateProgress(5 + filePct, `Analyzing file ${i + 1} of ${pdfBase64List.length}...`);

      const result = await extractScope(pdfBase64List[i], client, projectContext, async (pct, step) => {
        await updateProgress(5 + filePct + Math.round((pct / 100) * (70 / pdfBase64List.length)), step);
      });

      finalResult = i === 0 ? result : mergeResults(finalResult, result);
    }

    let idCounter = 1;
    finalResult.items = finalResult.items.map(item => ({
      ...item,
      id: `SOW-${String(idCounter++).padStart(3, "0")}`,
    }));

    finalResult.meta.total_items = finalResult.items.length;
    finalResult.meta.included_count = finalResult.items.filter(i => i.inclusion_status === "included").length;
    finalResult.meta.excluded_count = finalResult.items.filter(i => i.inclusion_status === "excluded" || i.inclusion_status === "by_others").length;
    finalResult.meta.clarification_count = finalResult.items.filter(i => i.inclusion_status === "needs_clarification").length;

    return finalResult;
  },
});

scopeRouter.post(
  "/analyse",
  upload.array("files", 10),
  async (req: Request, res: Response) => {
    const files = req.files as Express.Multer.File[];
    try {
      if (!files?.length) {
        return res.status(400).json({ error: "No PDF files uploaded" });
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
      if (projectInfo.bid_date) contextParts.push(`Bid Date: ${projectInfo.bid_date}`);
      if (projectInfo.project_address) contextParts.push(`Project Address: ${projectInfo.project_address}`);
      if (projectInfo.square_footage) contextParts.push(`Square Footage: ${projectInfo.square_footage}`);
      if (projectInfo.num_floors) contextParts.push(`Number of Floors: ${projectInfo.num_floors}`);
      if (projectInfo.drawing_scale) contextParts.push(`Drawing Scale: ${projectInfo.drawing_scale}`);
      if (scopeInclusions.length > 0) contextParts.push(`Scope Inclusions: ${scopeInclusions.join(", ")}`);
      if (projectInfo.scope_exclusions) contextParts.push(`Scope Exclusions: ${projectInfo.scope_exclusions}`);
      if (projectInfo.notes) contextParts.push(`Notes: ${projectInfo.notes}`);
      const userPrompt = req.body.user_prompt || "";
      if (userPrompt) contextParts.push(`\n=== CUSTOM INSTRUCTIONS FROM USER ===\n${userPrompt}\n\nIMPORTANT: The instructions above act as a FILTER. Only extract and return items that match these instructions. Exclude all items that do not satisfy the user's criteria. If the user specifies particular rooms, categories, materials, or conditions, your output must contain ONLY items that match — omit everything else.`);

      const userId = await tryGetUserId(req);
      const trainingCtx = await buildTrainingContext(userId, "scope");
      if (trainingCtx) contextParts.push(trainingCtx);

      const projectContext = contextParts.join("\n");

      const pdfBase64List = files.map(f => fs.readFileSync(f.path).toString("base64"));
      cleanTmpFiles(files);

      const { jobId, queuePosition } = await enqueueJob("scope-analyse", {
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

scopeRouter.get("/status/:jobId", async (req: Request, res: Response) => {
  try {
    const status = await getJobStatus(req.params.jobId);
    if (!status) return res.status(404).json({ error: "Job not found" });

    const result = status.resultData as ScopeResult | undefined;

    res.json({
      status: status.status === "queued" ? "pending" : status.status,
      progress: status.progress,
      currentStep: status.currentStep,
      items: result?.items,
      meta: result?.meta,
      error: status.error,
      queuePosition: status.queuePosition,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

scopeRouter.post("/download-reference-pdf", async (req: Request, res: Response) => {
  try {
    const { items, meta, projectInfo } = req.body;
    if (!items?.length) return res.status(400).json({ error: "No scope items" });

    const { generateScopeReferencePdf } = await import("../services/scopeReferencePdf");
    const pdfBuffer = await generateScopeReferencePdf(items, meta, projectInfo || {});

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="Scope_Reference_${(projectInfo?.project_name || "Project").replace(/[^a-zA-Z0-9]/g, "_")}.pdf"`);
    res.send(pdfBuffer);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

scopeRouter.post("/download-excel", async (req: Request, res: Response) => {
  try {
    const { items, meta, projectInfo } = req.body;
    if (!items?.length) return res.status(400).json({ error: "No scope items" });

    const { buildScopeWorkbook } = await import("../services/workbookExport");
    const buffer = await buildScopeWorkbook(items, meta, projectInfo || {});

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="A2Z_Workbook_${(projectInfo?.project_name || "Project").replace(/[^a-zA-Z0-9]/g, "_")}.xlsx"`);
    res.send(buffer);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

scopeRouter.post("/download-clarifications", async (req: Request, res: Response) => {
  try {
    const { items, meta, projectInfo } = req.body;
    const clarificationItems = (items || []).filter((i: ScopeItem) => i.inclusion_status === "needs_clarification");
    const clarifications = meta?.clarifications || [];

    const { generateClarificationPdf } = await import("../services/scopeReferencePdf");
    const pdfBuffer = await generateClarificationPdf(clarificationItems, clarifications, projectInfo || {});

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="Clarification_List_${(projectInfo?.project_name || "Project").replace(/[^a-zA-Z0-9]/g, "_")}.pdf"`);
    res.send(pdfBuffer);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
