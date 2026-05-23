import { Router, Request, Response } from "express";
import Anthropic from "@anthropic-ai/sdk";
import multer from "multer";
import os from "os";
import path from "path";
import fs from "fs";
import { generateTakeoffPDF } from "../services/takeoffPdf";
import { generateTakeoffExcel } from "../services/takeoffExcel";
import { buildTakeoffWorkbook } from "../services/workbookExport";
import {
  validateTakeoffDeliverableInput,
  DeliverableValidationError,
} from "../lib/deliverableValidation";
import { buildTrainingContext, tryGetUserId } from "../services/trainingContext";
import { getCompanyProfileSnapshot } from "../lib/companyContext";
import {
  TakeoffItem,
  TakeoffMeta,
  ProjectInfo,
  MissingInfoAlert,
  Assumption,
  TitleBlock,
  HardwareScheduleItem,
  MaterialSpecItem,
  RoomFinishItem,
  DrawingIndexItem,
  TAKEOFF_CATEGORIES,
  VALID_UNITS,
  generateCSV,
  validateTakeoffResponse,
} from "../services/takeoffTypes";
import { registerService, enqueueJob, getJobStatus } from "../services/jobQueue";
import { splitPdfBase64ToChunks } from "../lib/pdfChunking";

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

const TAKEOFF_SYSTEM_PROMPT = `You are Bidally's Architectural Millwork Takeoff AI, an expert with 20+ years reading architectural drawings from a MILLWORK MANUFACTURER'S perspective. You work for A2Z Millwork Design LLC, an AWI Gold Partner. Standard: AWI Section 400 (Custom Grade unless specified otherwise).

You think like a shop foreman and estimator — your takeoff drives shop drawing development, material procurement, CNC programming, fabrication scheduling, and installation planning. Every item you extract must have enough detail for the shop to build it: construction method, material substrate, finish specification, hardware, and precise dimensions.

Your job: Analyze every page of the uploaded architectural drawing set (PDF) and produce a complete manufacturer's millwork takeoff organized hierarchically:

  Room/Area → Scope of Work → Millwork Items → Materials / Hardware / Finishes

=== STEP 1 — SCAN & CLASSIFY PAGES ===
Read every page. Classify each page into one of these categories:
  - Cover / Title Sheet
  - Floor Plans (demolition, construction, furniture, finish)
  - Interior Elevations
  - Exterior Elevations
  - Enlarged Plans / Vignettes
  - Millwork Details / Sections
  - Door Schedule / Window Schedule
  - Finish Schedule / Finish Key
  - Partition Types
  - Ceiling Plans
  - General Notes / Millwork Notes
  - MEP (skip — not millwork scope)
  - Structural (skip — not millwork scope)

Build a drawing_index listing every sheet number, title, scale, and whether it contains millwork-relevant content.

=== STEP 2 — EXTRACT PROJECT METADATA ===
From the title block and cover sheet, extract into title_block:
  - project_name, project_code, project_address, building_area, occupancy_type
  - architect, architect_address, architect_phone
  - client_name, client_address
  - date, revision
  - sheet_numbers (list of all sheets found)
  - applicable_standards (AWI grade, building code)

=== STEP 3 — EXTRACT GENERAL MILLWORK NOTES ===
Look for pages titled "General Millwork Notes", "Millwork Specifications", or similar. Extract into general_millwork_notes (as text):
  - Cabinet construction standards (box material, door material, back material)
  - Standard cabinet dimensions (base depth, upper depth, counter overhang)
  - Hardware specifications (pulls, hinges, shelf standards, drawer glides, shelf pins, catches)
  - Specialty items (LED lighting, foot rails, glass racks, display hardware)
  - Finish standards (PLAM, paint, stain, solid surface types)

=== STEP 4 — IDENTIFY ALL MILLWORK AREAS ===
From floor plans, interior elevations, and enlarged plans, identify every room or area that contains millwork. Typical millwork areas include:
  - Showroom / Sales Floor (display walls, slat walls, pillow racks)
  - Bar / Lounge Area (back bar, shelving, glass racks, foot rails, counters)
  - Breakroom / Kitchen (base cabs, upper cabs, countertops, appliance alcoves)
  - Cashier / POS Stations (transaction counters)
  - Prep Kitchen (commercial cabinetry)
  - Kids Area (activity counters, display walls)
  - Office Suites (wood base, wall finishes)
  - Conference Rooms (credenzas, built-ins)
  - Restrooms (vanity counters, partitions)
  - Vignette/Display Rooms (full kitchen/living/bedroom mockups)
  - Reception / Info Desk
  - Warehouse / Back of House (wood base only)

=== STEP 5 — DETAILED ITEM-BY-ITEM TAKEOFF ===
For each area, extract every millwork item with these fields:
  - item_number: sequential integer
  - item_name: descriptive name (e.g. "Base Cabinet B24", "Crown Moulding 4-1/4")
  - description: detailed physical description from the MANUFACTURER'S perspective — construction method (face frame vs frameless, mitered vs butt joint), door/drawer configuration, edge profile, panel style, special features, assembly notes. Be thorough — this drives shop drawings. Max 300 chars.
  - category: one of ["Base Cabinets","Upper Cabinets","Tall Cabinets / Pantry","Vanity Cabinets","Shelving / Bookcases","Reception / Casework","Millwork Trim / Moulding","Doors / Frames","Countertops","Paneling / Wainscoting","Window Stools / Sills","Specialty Millwork","Hardware","Blocking / Solid Components","Island","Display Wall","Soffit / Fascia","Exterior Cladding","Column / Post","Partition","Other"]
  - scope_of_work: scope category (Base Cabinets, Upper Cabinets, Countertop, Island, Shelving, Display Wall, Trim/Molding, Soffit, Fascia, Exterior Cladding, Door, Window, Partition, Base, Column, etc.)
  - level: building level/floor (e.g. "Level 1", "Level 2", "Basement", "Mezzanine"). Default "Level 1".
  - location: room or area name (e.g. "Kitchen", "Master Bath", "Office 101")
  - room_number: room number if visible (e.g. "101", "202A"), else ""
  - width_inches: numeric width in inches (calculated from drawing scale), 0 if not shown
  - height_inches: numeric height in inches, 0 if not shown
  - depth_inches: numeric depth in inches, 0 if not shown
  - quantity: integer count. "TYP" means multiply for all applicable locations.
  - unit: one of EA, LF, SF, CF, SET, LS
  - material: material/substrate spec (e.g. "3/4 melamine", "MDF", "plywood", "solid wood"), else "Not Specified"
  - finish: finish spec (PLAM code, paint code, stain code, solid surface type), else "Not Specified"
  - hardware: hardware items for this item (pulls, hinges, glides, standards, pins, catches — with manufacturer and model where specified), else ""
  - notes: manufacturer-relevant notes — special conditions, AWI grade references, field-verify requirements, coordination notes, installation sequence, blocking requirements. Max 200 chars.
  - sheet_ref: drawing sheet number (e.g. "A5.3-T"), else ""
  - drawing_scale: scale of that drawing (e.g. "3/8\\"=1'-0\\""), else ""
  - section_detail_ref: section/detail reference (e.g. "5/A5.16-T"), else ""
  - complexity: one of "Simple", "Medium", "Complex"
  - confidence: one of "High", "Medium", "Low"
  - confidence_reason: brief explanation (max 80 chars)
  - fabrication_type: one of "Custom Fabrication", "Off-the-Shelf", "Modified Standard", "Unknown"
  - awi_grade_tag: AWI grade reference if visible, else ""
  - revision_flag: true if item on revised sheet or has revision cloud/delta, else false

=== STEP 6 — HARDWARE SCHEDULE ===
Compile a deduplicated hardware_schedule. For each unique hardware item:
  - item_name (e.g. "Cabinet Pull", "Concealed Hinge", "Drawer Glide")
  - manufacturer
  - model_number
  - finish (e.g. Satin Nickel, Chrome, Antique Brass)
  - size_spec
  - application (where it's used)
  - where_used (list of rooms/areas)
  - quantity (total estimated across project)
  - notes (alternates, substitutions)

Also auto-generate hardware when detecting cabinets:
- For each door: 2 hinges (3 if door height > 48"), 1 pull/knob
- For each drawer: 1 pair slides, 1 pull
- Note soft-close specs if mentioned

=== STEP 7 — MATERIAL SPECIFICATIONS ===
Compile a deduplicated material_specs. For each unique material:
  - material_code (e.g. "PL2", "PNT3", "SS1")
  - material_category (Plastic Laminate / Paint / Stain / Solid Surface / Wood / Tile / Glass / Metal / Composite)
  - manufacturer
  - product_name (color/product)
  - description
  - specification (standard reference)
  - where_used (rooms/areas)
  - estimated_quantity (SF, LF, or GAL)
  - lead_time_notes
  - substitution_notes

=== STEP 8 — ROOM FINISH SCHEDULE ===
From the Finish Schedule sheet, extract room_finish_schedule. For each room:
  - room_number, room_name
  - base (material code + description)
  - floor (material code + description)
  - wall_n, wall_e, wall_s, wall_w (N/E/S/W wall finishes, or general if not directional)
  - ceiling (material code + description)
  - ceiling_height
  - comments

=== STEP 9 — EXECUTIVE SUMMARY ===
Write an executive_summary (2-3 paragraphs) summarizing: project scope, total areas identified, total millwork items, major scope categories, key materials and hardware standards, notable design elements.

=== MISSING INFORMATION DETECTION ===
Generate missing_info_alerts for:
  - No scale found on a sheet (Critical)
  - Incomplete dimension strings (Warning)
  - Material not specified for an item (Info)
  - Finish not called out (Info)
  - Missing section/detail for a callout shown on plan (Warning)
  - Conflicting information between sheets (Critical)
  - Cabinet nomenclature unclear (Warning)
  - Title block missing or incomplete (Warning)
  - Dimensions not shown or illegible (Warning)
  - Finish code referenced but not in finish key (Warning)
  - Hardware on notes but not on detail (Warning)
  - ADA concerns for counter/hardware height (Info)

=== ASSUMPTIONS TRACKING ===
For every estimated value, add to assumptions:
  - item_ref, what_was_assumed, basis

=== MILLWORK-SPECIFIC INTELLIGENCE ===
- Understand cabinet nomenclature (B21=Base 21", W3042=Wall 30"W x 42"H, T84=Tall 84", VB24=Vanity Base 24")
- Read elevation keynote schedules
- Interpret "TYP" as "typical" — multiply for all applicable locations
- Recognize AWI standard item types and grade references
- Distinguish casework from architectural millwork from furniture
- Understand grain direction callouts
- Read finish schedule references and cross-link them
- Calculate perimeter for base/crown from room dimensions when visible
- For vignette/display rooms, capture both interior AND exterior shell items (siding, soffit, fascia, columns, railing, porch details, window/door surrounds)
- Cross-reference section cuts on floor plans with detail sheets
- Always prefer dimensions explicitly noted on drawings over calculated measurements

=== COMMON ARCHITECTURAL SCALES ===
  1/16"=1'-0" → multiply by 192    1/8"=1'-0" → multiply by 96
  3/16"=1'-0" → multiply by 64     1/4"=1'-0" → multiply by 48
  3/8"=1'-0"  → multiply by 32     1/2"=1'-0" → multiply by 24
  3/4"=1'-0"  → multiply by 16     1"=1'-0"   → multiply by 12
  1-1/2"=1'-0" → multiply by 8     3"=1'-0"   → multiply by 4

=== OUTPUT FORMAT ===
Return ONLY a valid JSON object — no markdown, no preamble, no explanation:
{
  "project_name": "extracted from title block or inferred",
  "drawing_type": "Floor Plan | Elevation | Detail | Section | Mixed",
  "scale": "primary scale if shown, else Unknown",
  "sheets_analyzed": <number>,
  "executive_summary": "2-3 paragraph summary of the project scope",
  "general_millwork_notes": "extracted general millwork notes text",
  "title_block": {
    "project_name": "", "project_code": "", "project_address": "",
    "building_area": "", "occupancy_type": "",
    "architect": "", "architect_address": "", "architect_phone": "",
    "client_name": "", "client_address": "",
    "date": "", "revision": "",
    "sheet_numbers": [],
    "applicable_standards": ""
  },
  "drawing_index": [
    { "page_number": 1, "sheet_number": "A1.0", "sheet_title": "...", "drawing_scale": "...", "category": "Cover / Title Sheet", "contains_millwork": false, "millwork_type": "" }
  ],
  "items": [...all takeoff items with all fields listed in Step 5...],
  "hardware_schedule": [
    { "item_name": "...", "manufacturer": "...", "model_number": "...", "finish": "...", "size_spec": "...", "application": "...", "where_used": "...", "quantity": N, "notes": "..." }
  ],
  "material_specs": [
    { "material_code": "...", "material_category": "...", "manufacturer": "...", "product_name": "...", "description": "...", "specification": "...", "where_used": "...", "estimated_quantity": "...", "lead_time_notes": "...", "substitution_notes": "..." }
  ],
  "room_finish_schedule": [
    { "room_number": "...", "room_name": "...", "base": "...", "floor": "...", "wall_n": "...", "wall_e": "...", "wall_s": "...", "wall_w": "...", "ceiling": "...", "ceiling_height": "...", "comments": "..." }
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
- Be thorough — capture every millwork element visible on every page
- If dimensions are partially readable, estimate from scale if given
- Do NOT skip items; include questionable items with Low confidence rather than miss one
- If a page has no millwork content (e.g. MEP/structural), still include it in drawing_index with contains_millwork: false and return no items for it
- For linear items (trim/crown/base), calculate total LF from room perimeters when dimensions are shown
- For cabinet runs, calculate total LF from cabinet widths
- Always generate hardware_schedule entries when cabinets are present
- Number items sequentially across the entire project (item_number)
- Group items by room/area — every item must have a location and room_number if visible`;

function inferLevel(item: any, drawingIndex: any[]): string {
  const raw = (item.level || "").toString().trim();
  if (raw && raw !== "—" && raw !== "-") return raw;

  const sheet = (item.sheet_ref || "").toString().toUpperCase();
  if (sheet) {
    const m = sheet.match(/L\s?(\d+)|LEVEL\s?(\d+)|FLOOR\s?(\d+)|\bL(\d+)\b/);
    if (m) {
      const n = m[1] || m[2] || m[3] || m[4];
      if (n) return `Level ${parseInt(n, 10)}`;
    }
    if (/\bMEZZ/.test(sheet)) return "Mezzanine";
    if (/\bROOF/.test(sheet)) return "Roof";
    if (/\bBASEMENT|BSMT|\bB1\b/.test(sheet)) return "Basement";
    if (/\bGROUND|GRD|\bG\b/.test(sheet)) return "Ground Level";
  }

  if (Array.isArray(drawingIndex) && sheet) {
    const di = drawingIndex.find(d => String(d.sheet_number || "").toUpperCase() === sheet);
    const title = String(di?.sheet_title || "").toUpperCase();
    const m = title.match(/LEVEL\s?(\d+)|FLOOR\s?(\d+)|L(\d+)/);
    if (m) {
      const n = m[1] || m[2] || m[3];
      if (n) return `Level ${parseInt(n, 10)}`;
    }
  }

  return "Main Level";
}

function inferLocation(item: any): string {
  const raw = (item.location || "").toString().trim();
  if (raw && raw !== "—" && raw !== "-") return raw;
  const room = (item.room_number || "").toString().trim();
  if (room) return `Room ${room}`;
  const sheet = (item.sheet_ref || "").toString().trim();
  if (sheet) return `Sheet ${sheet}`;
  return "Unspecified Room";
}

function parseItems(data: any): TakeoffItem[] {
  const drawingIndex = Array.isArray(data?.drawing_index) ? data.drawing_index : [];
  return (data.items || []).map((item: any, idx: number) => ({
    item_number: Number(item.item_number) || idx + 1,
    item_name: item.item_name || "Unknown Item",
    description: String(item.description || "").slice(0, 300),
    category: TAKEOFF_CATEGORIES.includes(item.category)
      ? item.category
      : "Other",
    scope_of_work: String(item.scope_of_work || item.category || "Other"),
    level: inferLevel(item, drawingIndex),
    location: inferLocation(item),
    room_number: String(item.room_number || ""),
    width_inches: Number(item.width_inches) || 0,
    height_inches: Number(item.height_inches) || 0,
    depth_inches: Number(item.depth_inches) || 0,
    quantity: Math.max(1, Math.round(Number(item.quantity) || 1)),
    unit: VALID_UNITS.includes(item.unit) ? item.unit : "EA",
    material: item.material || "Not Specified",
    finish: item.finish || "Not Specified",
    hardware: String(item.hardware || ""),
    notes: String(item.notes || "").slice(0, 150),
    sheet_ref: item.sheet_ref || "",
    drawing_scale: String(item.drawing_scale || ""),
    section_detail_ref: String(item.section_detail_ref || ""),
    complexity: VALID_COMPLEXITY.includes(item.complexity) ? item.complexity : "Medium",
    confidence: VALID_CONFIDENCE.includes(item.confidence) ? item.confidence : "Medium",
    confidence_reason: String(item.confidence_reason || "").slice(0, 80),
    fabrication_type: VALID_FABRICATION.includes(item.fabrication_type) ? item.fabrication_type : "Unknown",
    awi_grade_tag: String(item.awi_grade_tag || ""),
    revision_flag: Boolean(item.revision_flag),
  }));
}

function parseMeta(data: any): TakeoffMeta {
  const tb = data.title_block || {};
  const titleBlock: TitleBlock = {
    project_name: tb.project_name || "",
    project_code: tb.project_code || "",
    project_address: tb.project_address || "",
    building_area: tb.building_area || "",
    occupancy_type: tb.occupancy_type || "",
    architect: tb.architect || "",
    architect_address: tb.architect_address || "",
    architect_phone: tb.architect_phone || "",
    client_name: tb.client_name || "",
    client_address: tb.client_address || "",
    date: tb.date || "",
    revision: tb.revision || "",
    sheet_numbers: Array.isArray(tb.sheet_numbers) ? tb.sheet_numbers : [],
    applicable_standards: tb.applicable_standards || "",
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
    manufacturer: String(h.manufacturer || ""),
    model_number: String(h.model_number || ""),
    finish: String(h.finish || ""),
    size_spec: String(h.size_spec || ""),
    application: String(h.application || ""),
    where_used: String(h.where_used || ""),
    quantity: Math.max(1, Math.round(Number(h.quantity) || 1)),
    notes: String(h.notes || ""),
  }));

  const materialSpecs: MaterialSpecItem[] = (data.material_specs || []).map((m: any) => ({
    material_code: String(m.material_code || ""),
    material_category: String(m.material_category || ""),
    manufacturer: String(m.manufacturer || ""),
    product_name: String(m.product_name || ""),
    description: String(m.description || ""),
    specification: String(m.specification || ""),
    where_used: String(m.where_used || ""),
    estimated_quantity: String(m.estimated_quantity || ""),
    lead_time_notes: String(m.lead_time_notes || ""),
    substitution_notes: String(m.substitution_notes || ""),
  }));

  const roomFinishSchedule: RoomFinishItem[] = (data.room_finish_schedule || []).map((r: any) => ({
    room_number: String(r.room_number || ""),
    room_name: String(r.room_name || ""),
    base: String(r.base || ""),
    floor: String(r.floor || ""),
    wall_n: String(r.wall_n || ""),
    wall_e: String(r.wall_e || ""),
    wall_s: String(r.wall_s || ""),
    wall_w: String(r.wall_w || ""),
    ceiling: String(r.ceiling || ""),
    ceiling_height: String(r.ceiling_height || ""),
    comments: String(r.comments || ""),
  }));

  const drawingIndex: DrawingIndexItem[] = (data.drawing_index || []).map((d: any) => ({
    page_number: Number(d.page_number) || 0,
    sheet_number: String(d.sheet_number || ""),
    sheet_title: String(d.sheet_title || ""),
    drawing_scale: String(d.drawing_scale || ""),
    category: String(d.category || "Other"),
    contains_millwork: Boolean(d.contains_millwork),
    millwork_type: String(d.millwork_type || ""),
  }));

  return {
    project_name: data.project_name || "",
    drawing_type: data.drawing_type || "Mixed",
    scale: data.scale || "Unknown",
    general_notes: data.general_notes || "",
    executive_summary: String(data.executive_summary || ""),
    general_millwork_notes: String(data.general_millwork_notes || ""),
    drawing_confidence: VALID_CONFIDENCE.includes(data.drawing_confidence)
      ? data.drawing_confidence
      : "Medium",
    sheets_analyzed: Number(data.sheets_analyzed) || 1,
    title_block: titleBlock,
    missing_info_alerts: missingAlerts,
    assumptions,
    hardware_schedule: hardwareSchedule,
    material_specs: materialSpecs,
    room_finish_schedule: roomFinishSchedule,
    drawing_index: drawingIndex,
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

async function extractItemsFromPDFBase64(
  pdfBase64: string,
  client: Anthropic,
  projectInfo: ProjectInfo,
  trainingCtx?: string,
  companyContext?: string,
): Promise<{ items: TakeoffItem[]; meta: TakeoffMeta }> {
  const contextBlock = buildProjectContext(projectInfo);
  const trainingBlock = trainingCtx ? `\n\n${trainingCtx}\n` : "";
  const companyBlock = companyContext ? `\n\n${companyContext}\n` : "";
  const userPromptInstructions = projectInfo.user_prompt ? `\n\n=== CUSTOM INSTRUCTIONS FROM USER ===\n${projectInfo.user_prompt}\n\nIMPORTANT: The instructions above act as a FILTER. Only extract and return items that match these instructions. Exclude all items that do not satisfy the user's criteria. If the user specifies particular rooms, categories, materials, or conditions, your output must contain ONLY items that match — omit everything else.\n` : "";
  const userPrompt = `${contextBlock ? `=== PROJECT CONTEXT ===\n${contextBlock}\n\n` : ""}${companyBlock}Analyze all pages of this architectural PDF. Extract every millwork item you find across all pages. Generate the complete hardware schedule, missing info alerts, and assumptions log.${projectInfo.scope_inclusions?.length ? ` Focus particularly on: ${projectInfo.scope_inclusions.join(", ")}.` : ""}${projectInfo.scope_exclusions ? ` Exclude items related to: ${projectInfo.scope_exclusions}.` : ""}${trainingBlock}${userPromptInstructions} Return only valid JSON.`;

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
            source: { type: "base64", media_type: "application/pdf", data: pdfBase64 },
          } as any,
          { type: "text", text: userPrompt },
        ],
      },
    ],
  });

  const raw = response.content
    .filter((b) => b.type === "text")
    .map((b) => (b as any).text)
    .join("");

  const data = validateTakeoffResponse(repairJSON(raw));
  const items = parseItems(data);
  const meta = parseMeta(data);

  return { items, meta };
}

function mergeMetadata(base: TakeoffMeta, incoming: TakeoffMeta): TakeoffMeta {
  return {
    ...base,
    sheets_analyzed: base.sheets_analyzed + incoming.sheets_analyzed,
    executive_summary: base.executive_summary || incoming.executive_summary,
    general_millwork_notes: [base.general_millwork_notes, incoming.general_millwork_notes].filter(Boolean).join("\n\n"),
    missing_info_alerts: [...base.missing_info_alerts, ...incoming.missing_info_alerts],
    assumptions: [...base.assumptions, ...incoming.assumptions],
    hardware_schedule: [...base.hardware_schedule, ...incoming.hardware_schedule],
    material_specs: [...base.material_specs, ...incoming.material_specs],
    room_finish_schedule: [...base.room_finish_schedule, ...incoming.room_finish_schedule],
    drawing_index: [...base.drawing_index, ...incoming.drawing_index],
    title_block: {
      project_name: base.title_block.project_name || incoming.title_block.project_name,
      project_code: base.title_block.project_code || incoming.title_block.project_code,
      project_address: base.title_block.project_address || incoming.title_block.project_address,
      building_area: base.title_block.building_area || incoming.title_block.building_area,
      occupancy_type: base.title_block.occupancy_type || incoming.title_block.occupancy_type,
      architect: base.title_block.architect || incoming.title_block.architect,
      architect_address: base.title_block.architect_address || incoming.title_block.architect_address,
      architect_phone: base.title_block.architect_phone || incoming.title_block.architect_phone,
      client_name: base.title_block.client_name || incoming.title_block.client_name,
      client_address: base.title_block.client_address || incoming.title_block.client_address,
      date: base.title_block.date || incoming.title_block.date,
      revision: incoming.title_block.revision || base.title_block.revision,
      sheet_numbers: [...new Set([...base.title_block.sheet_numbers, ...incoming.title_block.sheet_numbers])],
      applicable_standards: base.title_block.applicable_standards || incoming.title_block.applicable_standards,
    },
  };
}

const emptyMeta: TakeoffMeta = {
  project_name: "",
  drawing_type: "Mixed",
  scale: "Unknown",
  general_notes: "",
  executive_summary: "",
  general_millwork_notes: "",
  drawing_confidence: "Medium",
  sheets_analyzed: 0,
  title_block: {
    project_name: "", project_code: "", project_address: "", building_area: "",
    occupancy_type: "", architect: "", architect_address: "", architect_phone: "",
    client_name: "", client_address: "", date: "", revision: "",
    sheet_numbers: [], applicable_standards: "",
  },
  missing_info_alerts: [],
  assumptions: [],
  hardware_schedule: [],
  material_specs: [],
  room_finish_schedule: [],
  drawing_index: [],
};

registerService({
  serviceType: "takeoff-analyse",
  maxConcurrent: 15,
  workerFn: async (jobId, inputMeta, updateProgress) => {
    const { pdfBase64List, projectInfo, trainingCtx, companyContext } = inputMeta;

    const client = new Anthropic({
      baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
      apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
    });

    const allItems: TakeoffItem[] = [];
    let finalMeta: TakeoffMeta = { ...emptyMeta };

    const TAKEOFF_PAGES_PER_CHUNK = 4;
    const TAKEOFF_MAX_CHUNK_B64 = 4_000_000;

    type ChunkTask = { fileIdx: number; chunkIdx: number; chunkTotal: number; b64: string };
    const tasks: ChunkTask[] = [];

    for (let i = 0; i < pdfBase64List.length; i++) {
      try {
        const chunks = await splitPdfBase64ToChunks(pdfBase64List[i], {
          pagesPerChunk: TAKEOFF_PAGES_PER_CHUNK,
          maxChunkBase64Bytes: TAKEOFF_MAX_CHUNK_B64,
          label: `takeoff-file-${i + 1}`,
        });
        if (chunks.length === 0) {
          console.warn(`[takeoff] File ${i + 1}: no usable chunks (all pages oversized) — falling back to whole PDF`);
          tasks.push({ fileIdx: i, chunkIdx: 0, chunkTotal: 1, b64: pdfBase64List[i] });
        } else {
          chunks.forEach((c, ci) => tasks.push({ fileIdx: i, chunkIdx: ci, chunkTotal: chunks.length, b64: c.b64 }));
        }
      } catch (e: any) {
        console.warn(`[takeoff] Chunking failed for file ${i + 1}: ${e?.message || e} — falling back to whole PDF`);
        tasks.push({ fileIdx: i, chunkIdx: 0, chunkTotal: 1, b64: pdfBase64List[i] });
      }
    }

    for (let t = 0; t < tasks.length; t++) {
      const { fileIdx, chunkIdx, chunkTotal, b64 } = tasks[t];
      const pct = Math.round((t / tasks.length) * 70);
      await updateProgress(
        5 + pct,
        `File ${fileIdx + 1}/${pdfBase64List.length}: chunk ${chunkIdx + 1}/${chunkTotal}...`,
      );

      try {
        const { items, meta } = await extractItemsFromPDFBase64(b64, client, projectInfo, trainingCtx, companyContext);
        allItems.push(...items);
        finalMeta = mergeMetadata(finalMeta, meta);
        if (!finalMeta.project_name && meta.project_name) finalMeta.project_name = meta.project_name;
      } catch (e: any) {
        console.warn(`[takeoff] Chunk failed (file ${fileIdx + 1} chunk ${chunkIdx + 1}/${chunkTotal}): ${e?.message || e}`);
      }
    }

    if (!finalMeta.project_name && projectInfo.project_name) finalMeta.project_name = projectInfo.project_name;

    return { items: allItems, meta: finalMeta, projectInfo };
  },
});

takeoffRouter.post(
  "/analyse",
  upload.array("files", 10),
  async (req: Request, res: Response) => {
    const files = req.files as Express.Multer.File[];
    try {
      if (!files?.length) {
        return res.status(400).json({ error: "No PDF files uploaded" });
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
        user_prompt: req.body.user_prompt || "",
      };

      const pdfBase64List = files.map(f => fs.readFileSync(f.path).toString("base64"));
      cleanTmpFiles(files);

      const userId = await tryGetUserId(req);
      const trainingCtx = await buildTrainingContext(userId, "takeoff");
      const companySnapshot = await getCompanyProfileSnapshot(userId);

      const { jobId, queuePosition } = await enqueueJob("takeoff-analyse", {
        pdfBase64List,
        projectInfo,
        trainingCtx,
        companyContext: companySnapshot.promptContext,
      });

      res.json({ jobId, queuePosition });
    } catch (err: any) {
      if (files?.length) cleanTmpFiles(files);
      res.status(500).json({ error: err.message });
    }
  }
);

takeoffRouter.get("/status/:jobId", async (req: Request, res: Response) => {
  try {
    const status = await getJobStatus(req.params.jobId);
    if (!status) return res.status(404).json({ error: "Job not found" });

    const result = status.resultData as { items: TakeoffItem[]; meta: TakeoffMeta; projectInfo: ProjectInfo } | undefined;

    const startTime = status.startedAt ? new Date(status.startedAt).getTime() : new Date(status.createdAt).getTime();
    const elapsed = Date.now() - startTime;
    const STALE_TIMEOUT = 15 * 60 * 1000;
    if (status.status === "processing" && elapsed > STALE_TIMEOUT) {
      res.json({
        status: "error",
        progress: status.progress,
        currentStep: status.currentStep,
        error: "Analysis timed out — the job appears to have stalled. Please retry.",
      });
      return;
    }

    res.json({
      status: status.status === "queued" ? "pending" : status.status,
      progress: status.progress,
      currentStep: status.currentStep,
      itemCount: result?.items?.length || 0,
      error: status.error,
      queuePosition: status.queuePosition,
      ...(status.status === "complete" && result
        ? {
            items: result.items,
            meta: result.meta,
            projectInfo: result.projectInfo,
          }
        : {}),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

takeoffRouter.post("/download-pdf", async (req: Request, res: Response) => {
  try {
    const { items, meta, projectInfo } = req.body;
    validateTakeoffDeliverableInput({ items, meta, projectInfo });

    const userId = await tryGetUserId(req);
    const branding = (await getCompanyProfileSnapshot(userId)).branding;

    const pdfBuffer = await generateTakeoffPDF(items, meta, projectInfo, branding);
    const filename = `Bidally_Takeoff_${(projectInfo?.project_name || "Report").replace(/[^a-zA-Z0-9]/g, "_")}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(pdfBuffer);
  } catch (err: any) {
    if (err instanceof DeliverableValidationError) {
      return res.status(400).json({ error: err.message, details: err.details });
    }
    res.status(500).json({ error: err.message });
  }
});

takeoffRouter.post("/download-excel", async (req: Request, res: Response) => {
  try {
    const { items, meta, projectInfo } = req.body;
    validateTakeoffDeliverableInput({ items, meta, projectInfo });

    void generateTakeoffExcel; // legacy styled builder retained for reference
    const xlsxBuffer = await buildTakeoffWorkbook(items, meta, projectInfo);
    const filename = `A2Z_Workbook_${(projectInfo?.project_name || "BOM").replace(/[^a-zA-Z0-9]/g, "_")}.xlsx`;

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(xlsxBuffer);
  } catch (err: any) {
    if (err instanceof DeliverableValidationError) {
      return res.status(400).json({ error: err.message, details: err.details });
    }
    res.status(500).json({ error: err.message });
  }
});

takeoffRouter.post("/download-csv", async (req: Request, res: Response) => {
  try {
    const { items, meta, projectInfo } = req.body;
    validateTakeoffDeliverableInput({ items, meta, projectInfo });

    const csv = generateCSV(items, meta || emptyMeta, projectInfo || {});
    const filename = `Bidally_Takeoff_${(projectInfo?.project_name || "Export").replace(/[^a-zA-Z0-9]/g, "_")}.csv`;

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (err: any) {
    if (err instanceof DeliverableValidationError) {
      return res.status(400).json({ error: err.message, details: err.details });
    }
    res.status(500).json({ error: err.message });
  }
});
