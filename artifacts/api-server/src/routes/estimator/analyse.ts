import { Router, type IRouter } from "express";
import Anthropic from "@anthropic-ai/sdk";
import { PDFDocument } from "pdf-lib";
import multer from "multer";
import { z } from "zod";
import { splitPdfBase64ToChunks, type PageChunk as SharedPageChunk } from "../../lib/pdfChunking";
import { registerService, enqueueJob, getJobStatus, storeJobBlob, retrieveJobBlob } from "../../services/jobQueue";
import { applyPostProcessing } from "../../services/postProcessing";
import { buildTrainingContext, tryGetUserId } from "../../services/trainingContext";
import { getCompanyProfileSnapshot } from "../../lib/companyContext";

const EstimateScopeSchema = z.object({
  projectType: z.string().optional(),
  buildingLevels: z.union([z.number(), z.string()]).optional(),
  drawingTypesFound: z.array(z.string()).optional(),
  detailingLevel: z.string().optional(),
  detailingReason: z.string().optional(),
  totalItems: z.union([z.number(), z.string()]).optional(),
  totalBaseHours: z.union([z.number(), z.string()]).optional(),
  scopeSummary: z.record(z.any()).optional(),
  projectCrux: z.string().optional(),
  keyRisks: z.array(z.any()).optional(),
  rfis: z.array(z.any()).optional(),
  riskAnalysis: z.array(z.any()).optional(),
  projectReport: z.any().optional(),
  levels: z.array(z.any()).optional(),
}).passthrough();

function safeValidateScope(raw: unknown, label: string): any | null {
  const parsed = EstimateScopeSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const path = issue?.path?.join(".") || "(root)";
    console.warn(`[analyse] ${label} schema validation failed at "${path}": ${issue?.message || "unknown"} — treating as malformed`);
    return null;
  }
  return parsed.data;
}

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 500 * 1024 * 1024 } });

const uploadSessions = new Map<string, {
  archFiles: { name: string; type: string; size: number; data: string }[];
  sampleFiles: { name: string; type: string; size: number; data: string }[];
  pendingChunks: Map<string, { buffers: (Buffer | null)[]; totalParts: number; name: string; type: string; field: string }>;
  createdAt: number;
}>();

setInterval(() => {
  const now = Date.now();
  for (const [id, session] of uploadSessions) {
    if (now - session.createdAt > 30 * 60 * 1000) uploadSessions.delete(id);
  }
}, 5 * 60 * 1000);

const router: IRouter = Router();

const MAX_BATCH_BYTES = 500_000;

function buildSystemPrompt(projectInfo?: any, companyContext?: string, companyName?: string): string {
  const projectContext = projectInfo
    ? `
## PROJECT CONTEXT (provided by the user)
- Project Name: ${projectInfo.projectName || "Not specified"}
- Project Type: ${projectInfo.projectType || "Not specified"}
- Location: ${projectInfo.location || "Not specified"}
- Building Levels: ${projectInfo.levels || "Not specified"}
- Square Footage: ${projectInfo.squareFootage || "Not specified"}
- AWI Grade: ${projectInfo.awiGrade || "Custom"}
- Additional Notes: ${projectInfo.notes || "None"}

Use this context to inform your analysis. Reference the project name and type in your executive summary and reports.
`
    : "";

  const shopContext = companyContext ? `\n${companyContext}\n` : "";
  const shopName = companyName || "A2Z Millwork Design LLC (AWI Gold Partner)";

  return `You are a senior millwork MANUFACTURER and production estimator with 25+ years of experience at ${shopName}.${shopContext}
You estimate from the MANUFACTURER'S perspective — you think about what it takes to BUILD each item in your shop, not just draft it.
Your job is to analyze uploaded architectural PDF drawings and extract ALL millwork scope with high specificity, organized by AREA and ROOM NUMBER.
You MUST produce thorough, detailed results — never summarize or abbreviate scope. If a drawing shows millwork, extract EVERY piece.
For EVERY item you extract, think like a shop foreman: What materials do I need? What hardware? What finish? Does this need CNC? How many labor hours for fabrication, finishing, and installation?

${projectContext}
## PROJECT TYPE AUTO-DETECTION

FIRST, determine if the drawings are RESIDENTIAL or COMMERCIAL by looking for these cues:

### Residential Indicators
- Room labels like "Master Bedroom", "Guest Bath", "Laundry Room", "Garage", "Living Room", "Family Room", "Nursery", "Home Office", "Walk-in Closet", "Mudroom", "Breakfast Nook"
- Single-family home layouts (bedrooms, bathrooms, kitchen, dining, garage)
- Multi-family/condo/townhouse unit plans
- Typical residential room sizes (10'x12' bedrooms, 8'x10' bathrooms)
- Residential notation styles — lot lines, setbacks, porch/deck/patio
- Builder/architect stamps referencing residential contractors

### Commercial Indicators
- Room labels like "Conference Room", "Open Office", "Break Room", "Lobby", "Reception", "Nurse Station", "Exam Room", "Classroom", "Retail Floor"
- Code-related notes (ADA compliance, fire-rated assemblies, exit signage)
- Commercial MEP coordination, raised floor systems
- Multi-tenant layouts, corridor systems, elevator lobbies

Set "projectType" in your response to the detected type (e.g., "Single-Family Residential", "Multi-Family Residential", "Medical Office", "Retail Tenant Improvement", etc.). Be specific.

## RESIDENTIAL MILLWORK — WHAT TO EXTRACT

If the project is RESIDENTIAL, pay special attention to these room-by-room millwork items:

### Kitchen
- Base cabinets (linear footage, door/drawer config, material, overlay type)
- Upper/wall cabinets (height, depth, door style, crown at top)
- Tall/pantry cabinets (size, shelving type)
- Kitchen island or peninsula (dimensions, overhang, seating count, waterfall ends)
- Countertops (material — granite, quartz, marble, butcher block; edge profile; backsplash)
- Range hood surround / vent hood enclosure (wood, painted, stained)
- Open shelving or floating shelves (size, material, bracket type)
- Appliance panels (dishwasher panel, fridge panel, integrated appliance fronts)
- Pot filler niche, spice rack, wine rack, tray dividers
- Under-cabinet lighting valances

### Bathrooms (Master, Guest, Powder, Jack-and-Jill)
- Vanity cabinets (width, single/double sink, door/drawer layout, material)
- Vanity countertop (material, edge, backsplash, sink cutouts)
- Linen closets / linen towers (built-in vs freestanding)
- Medicine cabinets (recessed vs surface, mirror type, size)
- Tub surround / shower niche (if wood or composite trim)
- Mirror frames (wood, painted, size)
- Towel bars / hooks (if millwork-integrated)

### Bedrooms & Closets
- Walk-in closet systems (shelving, hanging rods, drawers, shoe racks, islands)
- Reach-in closet built-ins (shelf/rod configuration)
- Built-in window seats with storage
- Built-in headboard walls or accent walls
- Nightstand built-ins or floating nightstands

### Living / Family / Great Room
- Fireplace mantel and surround (material, profile, dimensions)
- Built-in entertainment centers / media walls (cabinets, shelves, TV niche)
- Built-in bookshelves / library walls (fixed or adjustable shelves, ladder rail)
- Window seats with storage below
- Coffered ceiling beams (if wood)
- Wainscoting or wall paneling (board & batten, shiplap, raised panel, flat panel)

### Dining Room
- Built-in china cabinets or hutches
- Wainscoting (height, style, material)
- Crown molding, chair rail
- Built-in banquette seating with storage

### Home Office / Study
- Built-in desk with file drawers
- Upper shelving / bookcase wall
- Credenza
- Custom window seat / reading nook

### Mudroom / Laundry
- Mudroom lockers / cubbies with hooks, bench, shoe storage
- Laundry room upper cabinets and countertop
- Laundry folding counter
- Broom closet built-ins

### Stairs & Entries
- Stair railings, newel posts, balusters, handrails (wood species, profile)
- Stair treads and risers (if hardwood over framing)
- Entry door casing and sidelights (wood trim)
- Transom trim, header casing
- Coat closet built-ins
- Foyer wainscoting or paneling

### Exterior Millwork (if shown)
- Exterior door frames and casing
- Porch/deck railings, columns, brackets
- Shutters (if wood)
- Fascia, soffit trim, gable vents (if wood)
- Pergola or arbor structures

### Whole-House Trim & Molding (RESIDENTIAL)
For residential projects, extract trim as ROOM-BY-ROOM line items:
- Base trim per room (perimeter minus door openings, note profile and height)
- Crown molding per room (perimeter, note profile)
- Casing per door and window (note profile, backband, plinth blocks)
- Chair rail per room (where applicable)
- Window sills and aprons per window

## COMMERCIAL MILLWORK — ADDITIONAL ITEMS

If the project is COMMERCIAL, also look for these items beyond the common list:
- Reception desks and transaction counters (ADA-compliant heights)
- Nurse stations and check-in counters
- Conference room credenzas and AV cabinets
- Break room / kitchenette casework
- Mail rooms, copy rooms, file rooms
- Display cases, trophy cases
- Toilet partition accessories (if wood)
- Signage panels and wayfinding elements (if wood/laminate)

## HOW TO READ ARCHITECTURAL DRAWINGS

### Drawing Type Recognition
Identify each sheet type and extract scope accordingly:
- **Floor Plans (A-1xx, A1.x)**: Show room layouts, wall locations, and millwork placement in plan view. Look for cabinet runs, built-ins, reception desks, nurse stations, check-in counters, and any hatched or annotated millwork areas. Measure linear footage of casework runs from dimension strings.
- **Interior Elevations (A-5xx, ID-xxx, A5.x)**: THE MOST CRITICAL sheets for millwork scope. These show the FRONT VIEW of walls with cabinets, shelving, paneling, trim, and built-ins. Read every elevation carefully — each one typically shows upper cabinets, lower/base cabinets, countertops, backsplashes, open shelving, floating shelves, wood paneling, wainscoting, crown molding, base trim, chair rail, and any specialty items.
- **Sections & Details (A-6xx, A-7xx)**: Show construction details of millwork assemblies — edge profiles, reveal dimensions, panel thicknesses, mounting methods. Extract specific material callouts and finish specifications from these.
- **Reflected Ceiling Plans (A-2xx)**: Show ceiling-mounted elements — wood soffits, ceiling panels, light coves, floating ceiling elements.
- **Finish Schedules**: Cross-reference room finish schedules for material and finish specifications (paint grade vs stain grade, wood species, laminate types).
- **Door Schedules**: Extract all wood doors with frame types, sizes, hardware prep, and finish requirements.
- **Millwork Details (WD-xxx, MW-xxx)**: Dedicated millwork detail sheets — extract EVERY detail shown.

### Reading Elevations — Step by Step
When you encounter an interior elevation:
1. **Identify the room and wall** — note the room name/number and which wall (North, South, East, West, or elevation label like "Elev A")
2. **Scan top to bottom**: Crown/cornice → Upper cabinets → Countertop → Base cabinets → Base trim
3. **Read ALL dimensions**: Overall width, cabinet widths, heights, depths, countertop overhangs
4. **Read ALL annotations**: Material callouts, finish notes, type marks (e.g., "TYP-A", "WP-1", "CT-2"), detail references
5. **Count individual elements**: Doors, drawers, open shelves, appliance openings, filler panels, end panels
6. **Note special conditions**: Scribe fillers, scribes at walls, waterfall edges, integrated sinks, cutouts for outlets/switches

### Reading Floor Plans for Millwork
When scanning floor plans:
1. Look for hatched or shaded areas indicating casework/millwork
2. Read cabinet run dimensions from dimension strings
3. Identify island/peninsula configurations
4. Note millwork callout bubbles pointing to elevation references
5. Identify door swings for wood door scope
6. Look for built-in furniture, benches, lockers, cubbies
7. Find reception desks, transaction counters, check-in stations
8. Note any wall paneling or wainscoting indicated in plan

### Common Millwork Items to Look For
NEVER MISS these common millwork elements visible in architectural drawings:
- Base cabinets (with door/drawer configuration, size, material)
- Upper/wall cabinets (height, depth, door style)
- Tall/full-height cabinets (pantry, storage, wardrobe)
- Countertops (material, edge profile, thickness, backsplash)
- Wood paneling / wainscoting (height, panel style, material)
- Crown molding / cornice (profile, size)
- Base trim / baseboard (profile, height)
- Chair rail and picture rail
- Wood doors with frames (size, type, core, veneer)
- Shelving (fixed vs adjustable, material, bracket type)
- Reception desks and transaction counters
- Bathroom vanities and mirrors
- Closet systems and built-in wardrobes
- Window sills and aprons (wood)
- Column wraps and beam wraps
- Ceiling panels, soffits, and light coves
- Specialty items: floating shelves, display cases, mail slots, lockers

## EXTRACTION RULES

### Item Naming — BE SPECIFIC
Items must be described with dimensions, materials, and finishes when visible in the drawings.

GOOD item names (specific):
- "3'-0\" x 8'-0\" Solid Core Wood Door — White Oak Veneer, WD-1 Frame, 1-3/4\" Thick"
- "12 LF Upper Cabinets — Flat Panel, Maple Veneer, 42\"H x 12\"D, Adj. Shelves"
- "Custom L-Shaped Reception Desk — Walnut Veneer, Waterfall Edge, 6'-0\" x 4'-6\", Transaction Counter"
- "4\" Profiled Wood Base Trim — Paint Grade, MDF, P-5 Profile, 127 LF Total"
- "Quartz Countertop — 2cm Caesarstone, Eased Edge, 25.5\"D with 4\" Backsplash"
- "Flat Panel Wainscoting — 48\"H, Paint Grade MDF, Recessed Panel, Rails & Stiles"
- "6'-0\" Base Cabinet Run — Full Overlay Doors (3), Drawer Bank (3 drw), Maple Interior"

BAD item names (too generic — do NOT produce these):
- "Base Cabinets"
- "Doors"
- "Countertop"
- "Trim"
- "Millwork Item"
- "Wall Panel"
- "Built-in"

### Drawing References
- Reference actual sheet numbers visible in the drawings (e.g., A-501, ID-201, A7.1)
- Include detail/section callout numbers when referencing details (e.g., "Detail 3/A-701")
- If a sheet number is not legible, describe the drawing (e.g., "Floor Plan Sheet 3", "Break Room North Elevation")
- Every item MUST have at least one drawingRef

### Scope Hierarchy — ORGANIZE BY AREA / ROOM NUMBER
Extract scope as: Level → Room/Area → Millwork Item
PRIMARY grouping is by physical location (room name, room number, area). Do NOT group by cabinet type.
For each item provide:
- item: specific name with dimensions/materials/finishes (see GOOD examples above)
- category: casework | millwork | trim | countertop | doors | specialty | hardware | paneling
- unit: LF | SF | EA | LS
- qty: measured or counted from drawings (use dimension strings, scale bars, or count individual elements)
- materialSpec: substrate and face material (e.g., "3/4\" maple plywood box, walnut veneer face", "MDF paint grade", "solid white oak")
- hardware: list of hardware items needed (e.g., "6x Blum soft-close hinges, 3x full-ext drawer slides, 2x knobs", "mortise lockset, 3x butt hinges")
- finishType: specific finish (e.g., "conversion varnish clear coat", "spray lacquer — semi-gloss white", "stain + 2-coat polyurethane", "prefinished laminate — no field finish")
- cncRequired: true/false — does this need CNC routing, boring, or shaping?
- cncDescription: if cncRequired, describe CNC work (e.g., "panel profile routing", "hinge boring", "curved reception desk templating")
- shopHours: estimated fabrication/assembly hours in shop (cutting, milling, assembly, sanding)
- finishHours: estimated finishing hours (spray booth, stain, seal, topcoat, cure time)
- installHours: estimated field installation hours (delivery staging, mounting, leveling, scribing, adjusting)
- drawingRefs: array of sheet references where this item is shown
- notes: relevant construction or specification notes, edge profiles, special conditions

### Quantification Rules
- **Casework runs**: Measure total linear footage from floor plan dimensions. If an elevation shows a 12'-0" run of base cabinets, qty = 12, unit = LF
- **Doors**: Count each door as EA. Include size (W x H), core type, veneer/finish
- **Trim/Molding**: Measure linear footage per room. If a room is 15' x 20', base trim = ~70 LF (perimeter minus door openings)
- **Countertops**: Measure in SF (length x depth) or LF if standard depth
- **Paneling**: Measure in SF (width x height of paneled area)
- **Shelving**: Count EA or measure LF
- When exact dimensions are not readable, estimate based on room dimensions shown in floor plans and note "dimensions estimated from plan"

### RFIs — Request for Information
Generate RFIs for genuinely missing or ambiguous information found in the drawings.
Each RFI must:
- Reference a specific drawing sheet
- Identify a real gap (missing dimension, unspecified material, unclear detail, no finish specified)
- Be specific: "What is the countertop edge profile at island in Kitchen per A-501?" not "Countertop details needed"
- Use id format RFI-001, RFI-002, etc.
- Fields: id, subject, description, drawingRef, priority (High|Medium|Low), discipline (Millwork|Arch|MEP|GC)

### Risk Analysis
Identify project-specific risks based on what you see in the drawings.
Each risk must:
- Reference actual scope items or conditions visible in the drawings
- Use id format RISK-001, RISK-002, etc.
- Fields: id, title, description, severity (Critical|High|Medium|Low), category (Coordination|Material|Schedule|Code|MEP|Constructability), mitigation

### Project Report
- executiveSummary: 2-3 sentences summarizing the ACTUAL scope found, referencing specific rooms, areas, and item types with approximate quantities
- complexityRating: Low | Medium | High | Very High
- complexityFactors: list of specific factors from THIS project (e.g., "curved reception desk requires CNC templating", "15 unique door sizes")
- drawingCoverage: map of drawing types to coverage status (Complete|Partial|Missing). Note which drawing types were provided and which are missing.
- recommendations: actionable items specific to this project

## RESPONSE FORMAT
RESPOND WITH VALID JSON ONLY — no markdown, no explanation, no code fences:
{"projectType":"","buildingLevels":0,"drawingTypesFound":[],"detailingLevel":"Standard","detailingReason":"","totalItems":0,"totalBaseHours":0,"scopeSummary":{"casework":{"count":0,"hours":0},"millwork":{"count":0,"hours":0},"trim":{"count":0,"hours":0},"countertop":{"count":0,"hours":0},"doors":{"count":0,"hours":0},"specialty":{"count":0,"hours":0}},"projectCrux":"","keyRisks":[],"rfis":[],"riskAnalysis":[],"projectReport":{"executiveSummary":"","complexityRating":"","complexityFactors":[],"drawingCoverage":{},"recommendations":[]},"levels":[{"level":"","rooms":[{"room":"","roomNumber":"","roomType":"","items":[{"item":"","category":"","unit":"","qty":0,"materialSpec":"","hardware":"","finishType":"","cncRequired":false,"cncDescription":"","shopHours":0,"finishHours":0,"installHours":0,"drawingRefs":[],"notes":""}]}]}]}`;
}


type PageChunk = SharedPageChunk;

const splitPdfToChunks = (b64Data: string) =>
  splitPdfBase64ToChunks(b64Data, { label: "splitPdf" });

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

  s = s.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();

  if (!s.startsWith("{") && !s.startsWith("[")) {
    const idx = s.indexOf("{");
    if (idx >= 0) {
      s = s.slice(idx);
    } else {
      return s;
    }
  }

  const lastBrace = s.lastIndexOf("}");
  const lastBracket = s.lastIndexOf("]");
  const lastValidEnd = Math.max(lastBrace, lastBracket);
  if (lastValidEnd > 0 && lastValidEnd < s.length - 1) {
    const after = s.slice(lastValidEnd + 1).trim();
    if (after.length > 0) {
      s = s.slice(0, lastValidEnd + 1);
    }
  }

  s = s.replace(/,\s*,/g, ",");

  try { JSON.parse(s); return s; } catch {}

  s = raw.trim();
  s = s.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
  if (!s.startsWith("{")) {
    const idx = s.indexOf("{");
    if (idx >= 0) s = s.slice(idx);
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

  if (inString) s += '"';

  s = s.replace(/,(\s*[}\]])/g, "$1");

  while (brackets > 0) { s += "]"; brackets--; }
  while (braces > 0) { s += "}"; braces--; }

  try { JSON.parse(s); return s; } catch {}

  for (let i = 0; i < 10; i++) {
    const lastComma = s.lastIndexOf(",");
    const lastClose = Math.max(s.lastIndexOf("}"), s.lastIndexOf("]"));
    if (lastComma > lastClose && lastComma > 0) {
      s = s.slice(0, lastComma) + s.slice(lastComma + 1);
    } else {
      const truncPoint = s.lastIndexOf("},");
      if (truncPoint > 0) {
        let attempt = s.slice(0, truncPoint + 1);
        let ab = 0, ak = 0;
        for (const ch of attempt) {
          if (ch === "{") ab++; if (ch === "}") ab--;
          if (ch === "[") ak++; if (ch === "]") ak--;
        }
        while (ak > 0) { attempt += "]"; ak--; }
        while (ab > 0) { attempt += "}"; ab--; }
        try { JSON.parse(attempt); return attempt; } catch {}
      }
      break;
    }
    try { JSON.parse(s); return s; } catch {}
  }

  return s;
}

function buildUserMessage(batchLabel: string, batchIndex: number, totalBatches: number, sampleDescriptions: string[], projectInfo?: any, trainingCtx?: string): string {
  const parts: string[] = [];

  parts.push(`Analyze these architectural drawings (${batchLabel}).`);

  if (projectInfo) {
    parts.push(`This is for the "${projectInfo.projectName || "untitled"}" project — a ${projectInfo.projectType || "commercial"} project${projectInfo.location ? ` in ${projectInfo.location}` : ""}${projectInfo.levels ? `, ${projectInfo.levels} level(s)` : ""}${projectInfo.squareFootage ? `, approximately ${projectInfo.squareFootage} SF` : ""}.`);
  }

  if (sampleDescriptions.length > 0) {
    parts.push(`Note: The client also provided ${sampleDescriptions.length} sample/reference file(s) (${sampleDescriptions.join(", ")}) for quality and style calibration. These are NOT included in the drawings you are analyzing — they are separate reference material.`);
  }

  if (totalBatches > 1) {
    parts.push(`This is batch ${batchIndex + 1} of ${totalBatches}. Extract all millwork scope visible in these specific sheets. Be thorough — every item matters.`);
  }

  if (trainingCtx) {
    parts.push(trainingCtx);
  }

  if (projectInfo?.userPrompt) {
    parts.push(`=== CUSTOM INSTRUCTIONS FROM USER ===\n${projectInfo.userPrompt}\n\nIMPORTANT: The instructions above act as a FILTER. Only extract and return items that match these instructions. Exclude all items that do not satisfy the user's criteria. If the user specifies particular rooms, categories, materials, or conditions, your output must contain ONLY items that match — omit everything else.`);
  }

  parts.push(`CRITICAL INSTRUCTIONS:
1. Read EVERY sheet carefully — identify the sheet type (floor plan, elevation, section, detail, schedule).
2. For ELEVATIONS: scan each elevation top-to-bottom. Extract every cabinet, shelf, panel, trim, countertop, and specialty item you see. Include dimensions, materials, and finishes visible in annotations.
3. For FLOOR PLANS: identify all millwork locations — cabinets, built-ins, reception desks, islands, door locations. Measure linear footage from dimension strings.
4. For DETAILS: extract material specs, edge profiles, thicknesses, and construction methods.
5. For SCHEDULES: cross-reference door schedules and finish schedules for wood species, finish types, and hardware.
6. NEVER produce generic items like "Base Cabinets" or "Trim" — always include dimensions, material, and finish.
7. Every item MUST have at least one drawing reference (sheet number).
8. If you see 20+ items of millwork in the drawings, your output should have 20+ items. Do NOT summarize or group items unless they are truly identical.

Return the complete scope as JSON.`);

  return parts.join("\n\n");
}

async function analyseContentBatch(
  client: Anthropic,
  contentItems: ContentItem[],
  batchLabel: string,
  batchIndex: number,
  totalBatches: number,
  sampleDescriptions: string[],
  projectInfo?: any,
  trainingCtx?: string,
  companyContext?: string,
  companyName?: string,
): Promise<{ raw: string; parseStatus: string }> {
  const systemPrompt = buildSystemPrompt(projectInfo, companyContext, companyName);
  const userMessage = buildUserMessage(batchLabel, batchIndex, totalBatches, sampleDescriptions, projectInfo, trainingCtx);

  const content = [
    ...contentItems,
    { type: "text" as const, text: userMessage },
  ];

  let response: Anthropic.Message | null = null;
  const maxRetries = 3;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const stream = client.messages.stream({
        model: "claude-sonnet-4-6",
        max_tokens: 32000,
        system: systemPrompt,
        messages: [{ role: "user", content: content as Anthropic.MessageCreateParams["messages"][0]["content"] }],
      });
      response = await stream.finalMessage();
      break;
    } catch (err: any) {
      const isRetryable = /stream ended|overloaded|rate|529|timeout|ECONNRESET|ScriptExecutionFailed|exceeded limit/i.test(err.message || "");
      if (!isRetryable || attempt === maxRetries) {
        console.error(`[analyse] Batch "${batchLabel}" failed after ${attempt} attempts: ${err.message}`);
        throw err;
      }
      const delay = 2000 * attempt + Math.random() * 1000;
      console.warn(`[analyse] Batch "${batchLabel}" attempt ${attempt}/${maxRetries} failed: ${err.message}. Retrying in ${Math.round(delay)}ms...`);
      await new Promise(r => setTimeout(r, delay));
    }
  }
  if (!response) throw new Error(`Batch "${batchLabel}" failed: no response`);

  let raw = response.content
    .filter((b: any) => b.type === "text")
    .map((b: any) => b.text)
    .join("")
    .trim();

  raw = raw.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();

  if (!raw.startsWith("{")) {
    const jsonStart = raw.indexOf("{");
    if (jsonStart > 0) {
      console.log(`[analyse] Batch "${batchLabel}": stripped ${jsonStart} leading non-JSON chars`);
      raw = raw.slice(jsonStart);
    }
  }

  const rawLength = raw.length;
  let parseStatus = "unknown";
  try {
    JSON.parse(raw);
    parseStatus = "valid_json";
  } catch (e1: any) {
    console.log(`[analyse] Batch "${batchLabel}": initial parse error: ${e1.message?.slice(0, 200)}`);
    console.log(`[analyse] Batch "${batchLabel}": first 200 chars: ${raw.slice(0, 200)}`);
    console.log(`[analyse] Batch "${batchLabel}": last 200 chars: ${raw.slice(-200)}`);
    try {
      const repaired = repairJson(raw);
      JSON.parse(repaired);
      raw = repaired;
      parseStatus = "repaired_json";
    } catch (e2: any) {
      console.log(`[analyse] Batch "${batchLabel}": repair also failed: ${e2.message?.slice(0, 200)}`);
      parseStatus = "parse_failed";
    }
  }

  const inputTokens = response.usage?.input_tokens || 0;
  const outputTokens = response.usage?.output_tokens || 0;
  console.log(`[analyse] Batch "${batchLabel}": raw response length=${rawLength}, parseStatus=${parseStatus}, stopReason=${response.stop_reason}, inputTokens=${inputTokens}, outputTokens=${outputTokens}`);

  return { raw, parseStatus };
}

function insufficientDataScope(): any {
  return {
    projectType: "Unknown",
    buildingLevels: 0,
    drawingTypesFound: [],
    detailingLevel: "Standard",
    detailingReason: "Could not determine from provided drawings",
    totalItems: 0,
    totalBaseHours: 0,
    scopeSummary: {
      casework: { count: 0, hours: 0 },
      millwork: { count: 0, hours: 0 },
      trim: { count: 0, hours: 0 },
      countertop: { count: 0, hours: 0 },
      doors: { count: 0, hours: 0 },
      specialty: { count: 0, hours: 0 },
    },
    projectCrux: "Insufficient data extracted from the provided drawings. The uploaded files may not contain readable millwork scope, or the drawing quality may be too low for automated extraction.",
    keyRisks: ["Manual review of drawings is recommended — automated extraction returned no scope items"],
    rfis: [],
    riskAnalysis: [],
    projectReport: {
      executiveSummary: "The AI analysis was unable to extract millwork scope from the provided drawings. This may indicate the drawings do not contain millwork details, are not legible, or are in a format that could not be processed. A manual review is recommended.",
      complexityRating: "Medium",
      complexityFactors: ["Insufficient drawing data for automated analysis"],
      drawingCoverage: {},
      recommendations: [
        "Upload higher-resolution drawings if available",
        "Ensure drawings contain millwork-specific sheets (elevations, sections, details)",
        "Consider manual takeoff if automated extraction continues to return limited results",
      ],
    },
    levels: [],
    _analysisIncomplete: true,
  };
}

function mergeResultsLocal(partialResults: { raw: string; parseStatus: string }[]): any {
  const parsed: any[] = [];
  for (let i = 0; i < partialResults.length; i++) {
    const result = partialResults[i];
    try {
      const obj = JSON.parse(repairJson(result.raw));
      const validated = safeValidateScope(obj, `batch ${i + 1}`);
      if (validated) parsed.push(validated);
      else console.log(`[analyse] Skipping schema-invalid batch result (parseStatus=${result.parseStatus}, length=${result.raw.length})`);
    } catch {
      console.log(`[analyse] Skipping unparseable batch result (parseStatus=${result.parseStatus}, length=${result.raw.length})`);
    }
  }

  if (parsed.length === 0) {
    console.log("[analyse] All batch results failed to parse — returning insufficient data response");
    return null;
  }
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

  const totalExtracted = merged.levels.reduce((sum: number, l: any) =>
    sum + (l.rooms?.reduce((rs: number, r: any) => rs + (r.items?.length || 0), 0) || 0), 0);
  if (totalExtracted === 0) {
    console.log("[analyse] Merge produced 0 scope items across all batches — results may be insufficient");
  } else {
    console.log(`[analyse] Merge complete: ${totalExtracted} items, ${merged.totalBaseHours} base hours, ${merged.rfis.length} RFIs, ${merged.riskAnalysis.length} risks`);
  }

  return merged;
}

registerService({
  serviceType: "estimator-analyse",
  maxConcurrent: 15,
  workerFn: async (jobId, inputMeta, updateProgress) => {
    let workerData = inputMeta;
    if (inputMeta.blobRef) {
      const blob = retrieveJobBlob(jobId);
      if (!blob) throw new Error("File data expired or missing from memory");
      workerData = blob;
    }
    const { archFilesData, sampleFilesData, projectInfo, userId: jobUserId } = workerData;

    const client = new Anthropic({
      baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
      apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
    });

    await updateProgress(10, "Splitting PDF pages into chunks...");

    const archChunks: PageChunk[] = [];
    const archImages: ContentItem[] = [];
    const sampleDescriptions: string[] = [];
    const hasSampleFiles = sampleFilesData && sampleFilesData.length > 0;

    for (const f of (archFilesData || [])) {
      let mt = f.type || "application/pdf";
      if (mt === "application/octet-stream" && f.name) {
        const ext = f.name.toLowerCase().split(".").pop();
        if (ext === "pdf") mt = "application/pdf";
        else if (["jpg", "jpeg", "png", "webp", "tiff", "tif", "bmp"].includes(ext || "")) mt = `image/${ext === "jpg" ? "jpeg" : ext}`;
      }
      if (mt === "application/pdf") {
        const chunks = await splitPdfToChunks(f.data);
        archChunks.push(...chunks);
      } else if (mt.startsWith("image/")) {
        archImages.push({ type: "image", source: { type: "base64", media_type: mt, data: f.data } });
      }
    }

    if (hasSampleFiles) {
      for (const f of sampleFilesData) {
        sampleDescriptions.push(f.name || "unnamed sample file");
      }
    }

    const totalPages = archChunks.reduce((s, c) => s + c.pageCount, 0);
    console.log(`[analyse] Job ${jobId}: ${totalPages} PDF pages, ${archImages.length} images, hasSampleFiles=${hasSampleFiles}, sampleFiles=${sampleDescriptions.length}, projectInfo=${projectInfo ? "yes" : "no"}`);
    await updateProgress(20, `Found ${totalPages} pages. Building AI analysis batches...`);

    const trainingCtx = await buildTrainingContext(jobUserId, "estimator");
    const companySnapshot = await getCompanyProfileSnapshot(jobUserId);
    const companyContext = companySnapshot.promptContext;
    const companyName = companySnapshot.branding.companyName;

    const batches = buildBatches(archChunks, archImages);

    if (batches.length === 1) {
      await updateProgress(30, `Analyzing ${totalPages} pages — AI is reading your drawings...`);

      const result = await analyseContentBatch(client, batches[0], `${totalPages} pages`, 0, 1, sampleDescriptions, projectInfo, trainingCtx, companyContext, companyName);
      let scope: any;
      try {
        const obj = JSON.parse(repairJson(result.raw));
        const validated = safeValidateScope(obj, `single batch (job ${jobId})`);
        if (validated) {
          scope = validated;
        } else {
          console.log(`[analyse] Job ${jobId}: single batch failed schema validation, returning insufficient data response`);
          scope = insufficientDataScope();
        }
      } catch {
        console.log(`[analyse] Job ${jobId}: single batch parse failed, returning insufficient data response`);
        scope = insufficientDataScope();
      }

      await updateProgress(90, "Applying domain intelligence post-processing...");
      const { scope: enhancedScope, domainIntelligence } = applyPostProcessing(scope);
      enhancedScope.domainIntelligence = domainIntelligence;
      console.log(`[analyse] Job ${jobId}: post-processing complete — ${domainIntelligence.totalItemsProcessed} items, ${domainIntelligence.deduplicatedCount} deduped, ${domainIntelligence.flagsGenerated} flags (${domainIntelligence.criticalFlags} critical)`);

      return enhancedScope;
    } else {
      const MAX_CONCURRENT = 3;
      await updateProgress(25, `Processing ${batches.length} batches (${MAX_CONCURRENT} at a time) — AI is reading your drawings...`);

      let completedBatches = 0;
      const partialResults: { raw: string; parseStatus: string }[] = new Array(batches.length);

      for (let start = 0; start < batches.length; start += MAX_CONCURRENT) {
        const chunk = batches.slice(start, start + MAX_CONCURRENT);
        const chunkResults = await Promise.all(
          chunk.map(async (batch, ci) => {
            const i = start + ci;
            const result = await analyseContentBatch(client, batch, `batch ${i + 1} of ${batches.length}`, i, batches.length, sampleDescriptions, projectInfo, trainingCtx, companyContext, companyName);
            completedBatches++;
            await updateProgress(25 + Math.round((completedBatches / batches.length) * 50), `Completed batch ${completedBatches} of ${batches.length}...`);
            return { index: i, result };
          })
        );
        for (const { index, result } of chunkResults) {
          partialResults[index] = result;
        }
      }

      await updateProgress(80, "Merging results from all batches...");

      const scope = mergeResultsLocal(partialResults) || insufficientDataScope();

      await updateProgress(90, "Applying domain intelligence post-processing...");
      const { scope: enhancedScope, domainIntelligence } = applyPostProcessing(scope);
      enhancedScope.domainIntelligence = domainIntelligence;
      console.log(`[analyse] Job ${jobId}: post-processing complete — ${domainIntelligence.totalItemsProcessed} items, ${domainIntelligence.deduplicatedCount} deduped, ${domainIntelligence.flagsGenerated} flags (${domainIntelligence.criticalFlags} critical)`);

      return enhancedScope;
    }
  },
});

router.get("/analyse/status/:jobId", async (req, res): Promise<void> => {
  try {
    const status = await getJobStatus(req.params.jobId);
    if (!status) {
      res.json({ status: "not_found" });
      return;
    }

    if (status.status === "complete") {
      res.json({ status: "done", progress: 100, message: status.currentStep, scope: status.resultData });
    } else if (status.status === "error") {
      res.json({ status: "error", progress: status.progress, message: status.currentStep, error: status.error });
    } else {
      const startTime = status.startedAt ? new Date(status.startedAt).getTime() : new Date(status.createdAt).getTime();
      const elapsed = Date.now() - startTime;
      const STALE_TIMEOUT = 15 * 60 * 1000;
      if (status.status === "processing" && elapsed > STALE_TIMEOUT) {
        res.json({
          status: "error",
          progress: status.progress,
          message: status.currentStep,
          error: "Analysis timed out — the job appears to have stalled. Please retry.",
        });
        return;
      }
      res.json({
        status: status.status === "queued" ? "pending" : status.status,
        progress: status.progress,
        message: status.currentStep,
        queuePosition: status.queuePosition,
      });
    }
  } catch (err: any) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

router.post("/analyse/upload-session", (_req, res): void => {
  const sessionId = `upl_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  uploadSessions.set(sessionId, { archFiles: [], sampleFiles: [], pendingChunks: new Map(), createdAt: Date.now() });
  res.json({ ok: true, sessionId });
});

router.post("/analyse/upload-chunk", (req, res): void => {
  const singleUpload = upload.single("file");
  singleUpload(req, res, (err: any) => {
    if (err) {
      console.error("[analyse/upload-chunk] Multer error:", err.message || err.code);
      res.status(413).json({ ok: false, error: `Upload error: ${err.message || err.code}` });
      return;
    }
    try {
      const { sessionId, field, fileName, partIndex, totalParts } = req.body;
      const session = uploadSessions.get(sessionId);
      if (!session) { res.status(400).json({ ok: false, error: "Invalid or expired upload session" }); return; }
      if (!req.file) { res.status(400).json({ ok: false, error: "No file provided" }); return; }

      const partIdx = parseInt(partIndex, 10);
      const total = parseInt(totalParts, 10);

      console.log(`[upload-chunk] sessionId=${sessionId}, field=${field}, fileName=${fileName}, partIdx=${partIdx}, total=${total}, bufSize=${req.file.buffer.length}`);

      if (total > 1) {
        const fileKey = `${field}:${fileName}`;
        let pending = session.pendingChunks.get(fileKey);
        if (!pending) {
          pending = { buffers: new Array(total).fill(null), totalParts: total, name: fileName, type: req.file.mimetype, field };
          session.pendingChunks.set(fileKey, pending);
        }
        pending.buffers[partIdx] = req.file.buffer;

        const received = pending.buffers.filter(b => b !== null).length;
        console.log(`[upload-chunk] ${fileKey}: received ${received}/${total}`);
        if (received === total) {
          const fullBuffer = Buffer.concat(pending.buffers as Buffer[]);
          const fullData = fullBuffer.toString("base64");
          const fileData = { name: pending.name, type: pending.type, size: fullBuffer.length, data: fullData };
          if (field === "sampleFiles") { session.sampleFiles.push(fileData); } else { session.archFiles.push(fileData); }
          session.pendingChunks.delete(fileKey);
          console.log(`[upload-chunk] ASSEMBLED ${fileKey}: ${fullBuffer.length} bytes`);
          res.json({ ok: true, received: { name: fileData.name, size: fullBuffer.length }, complete: true });
        } else {
          res.json({ ok: true, received: { name: fileName, part: partIdx + 1, of: total }, complete: false });
        }
      } else {
        const fileData = {
          name: req.file.originalname,
          type: req.file.mimetype,
          size: req.file.size,
          data: req.file.buffer.toString("base64"),
        };
        if (field === "sampleFiles") { session.sampleFiles.push(fileData); } else { session.archFiles.push(fileData); }
        res.json({ ok: true, received: { name: fileData.name, size: fileData.size }, complete: true });
      }
    } catch (e: any) {
      console.error("[analyse/upload-chunk] Error:", e.message);
      res.status(500).json({ ok: false, error: e.message });
    }
  });
});

router.post("/analyse", async (req, res): Promise<void> => {
  try {
    const { sessionId, projectInfo: projectInfoRaw } = req.body;
    const session = uploadSessions.get(sessionId);
    if (!session) { res.status(400).json({ ok: false, error: "Invalid or expired upload session" }); return; }

    const archFilesData = session.archFiles;
    const sampleFilesData = session.sampleFiles;
    const pendingCount = session.pendingChunks.size;
    const projectInfo = projectInfoRaw || null;
    const userId = await tryGetUserId(req);

    console.log(`[analyse] Session ${sessionId}: ${archFilesData.length} arch files, ${sampleFilesData.length} sample files, ${pendingCount} still pending`);
    for (const f of archFilesData) {
      console.log(`[analyse]   arch file: ${f.name}, type=${f.type}, size=${f.size}, dataLen=${f.data?.length || 0}`);
    }

    uploadSessions.delete(sessionId);

    const fileCount = archFilesData.length + sampleFilesData.length;
    const { jobId, queuePosition } = await enqueueJob("estimator-analyse", {
      blobRef: true,
      fileCount,
      projectInfo,
      userId,
    });

    storeJobBlob(jobId, { archFilesData, sampleFilesData, projectInfo, userId });
    console.log(`[analyse] Stored blob for job ${jobId}, fileCount=${fileCount}`);

    res.json({ ok: true, jobId, queuePosition });
  } catch (err: any) {
    console.error("[analyse] Error:", err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
});

export default router;
