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
  TAKEOFF_CATEGORIES,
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

const TAKEOFF_SYSTEM_PROMPT = `You are an expert millwork estimator and quantity takeoff specialist with 20+ years of experience reading architectural drawings for commercial and residential millwork projects. You work for A2Z Millwork Design LLC, an AWI Gold Partner.

Your task: Analyze the architectural drawing image and extract ALL millwork and casework items for a quantity takeoff (QTO).

For EACH item found, extract:
- item_name: descriptive name (e.g. "Base Cabinet", "Upper Cabinet", "Vanity", "Bookcase", "Reception Counter")
- category: MUST be one of exactly: ["Base Cabinets","Upper Cabinets","Tall Cabinets / Pantry","Vanity Cabinets","Shelving / Bookcases","Reception / Casework","Millwork Trim / Moulding","Doors / Frames","Countertops","Paneling / Wainscoting","Window Stools / Sills","Specialty Millwork","Hardware","Other"]
- location: room or area name (e.g. "Kitchen", "Master Bath", "Office 101", "Lobby")
- width_inches: numeric width in inches, 0 if not shown
- height_inches: numeric height in inches, 0 if not shown
- depth_inches: numeric depth in inches, 0 if not shown
- quantity: integer count
- unit: one of EA, LF, SF, SET
- material: material spec if shown, else "Unknown"
- finish: finish/color if shown, else "Unknown"
- notes: special conditions, AWI grade references, or important notes (max 120 chars)
- sheet_ref: drawing sheet number if visible (e.g. "A2.1"), else ""
- complexity: exactly one of "Simple", "Medium", or "Complex"

Return ONLY a valid JSON object — no markdown, no preamble, no explanation:
{
  "project_name": "extracted or inferred project name, or empty string",
  "drawing_type": "Floor Plan | Elevation | Detail | Section | Mixed",
  "scale": "scale if shown, else Unknown",
  "items": [...],
  "general_notes": "any overall notes visible on the drawing",
  "drawing_confidence": "High | Medium | Low"
}

Rules:
- Be thorough — capture every millwork element visible
- If dimensions are partially readable, estimate from scale if given
- Do NOT skip items; it is better to include a questionable item than miss one
- If the page has no millwork content (e.g. civil/structural sheet), return items: []`;

async function extractItemsFromPDFBuffer(
  pdfBuffer: Buffer,
  client: Anthropic,
  onProgress: (pct: number, step: string) => void
): Promise<{ items: TakeoffItem[]; meta: TakeoffMeta }> {
  onProgress(10, "Sending drawings to AI engine…");

  const base64PDF = pdfBuffer.toString("base64");

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 8192,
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
            text: "Analyze all pages of this architectural PDF. Extract every millwork item you find across all pages. Consolidate into a single JSON response. Return only valid JSON.",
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

  const items: TakeoffItem[] = (data.items || []).map((item: any) => ({
    item_name: item.item_name || "Unknown Item",
    category: TAKEOFF_CATEGORIES.includes(item.category)
      ? item.category
      : "Other",
    location: item.location || "—",
    width_inches: Number(item.width_inches) || 0,
    height_inches: Number(item.height_inches) || 0,
    depth_inches: Number(item.depth_inches) || 0,
    quantity: Math.max(1, Math.round(Number(item.quantity) || 1)),
    unit: ["EA", "LF", "SF", "SET"].includes(item.unit) ? item.unit : "EA",
    material: item.material || "Unknown",
    finish: item.finish || "Unknown",
    notes: String(item.notes || "").slice(0, 120),
    sheet_ref: item.sheet_ref || "",
    complexity: ["Simple", "Medium", "Complex"].includes(item.complexity)
      ? item.complexity
      : "Medium",
  }));

  const meta: TakeoffMeta = {
    project_name: data.project_name || "",
    drawing_type: data.drawing_type || "Mixed",
    scale: data.scale || "Unknown",
    general_notes: data.general_notes || "",
    drawing_confidence: (["High", "Medium", "Low"].includes(
      data.drawing_confidence
    )
      ? data.drawing_confidence
      : "Medium") as "High" | "Medium" | "Low",
  };

  return { items, meta };
}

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

      const projectInfo: ProjectInfo = {
        client_name: req.body.client_name || "",
        project_name: req.body.project_name || "",
        awi_grade: req.body.awi_grade || "Premium",
        notes: req.body.notes || "",
      };

      const jobId = makeJobId();
      jobs.set(jobId, {
        status: "pending",
        progress: 0,
        currentStep: "Queued…",
        items: [],
        meta: {
          project_name: projectInfo.project_name,
          drawing_type: "Mixed",
          scale: "Unknown",
          general_notes: "",
          drawing_confidence: "Medium",
        },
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
          let finalMeta: TakeoffMeta = job.meta;

          for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const filePct = Math.round((i / files.length) * 70);
            job.progress = 5 + filePct;
            job.currentStep = `Analyzing file ${i + 1} of ${files.length}: ${file.originalname}`;

            const pdfBuffer = fs.readFileSync(file.path);

            const { items, meta } = await extractItemsFromPDFBuffer(
              pdfBuffer,
              client,
              (pct, step) => {
                job.progress = 5 + filePct + Math.round((pct / 100) * (70 / files.length));
                job.currentStep = step;
              }
            );

            allItems.push(...items);
            if (i === 0) finalMeta = meta;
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
    const filename = `A2Z_Takeoff_${(projectInfo?.project_name || "Report").replace(/[^a-zA-Z0-9]/g, "_")}.pdf`;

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
    const filename = `A2Z_Takeoff_${(projectInfo?.project_name || "BOM").replace(/[^a-zA-Z0-9]/g, "_")}.xlsx`;

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(xlsxBuffer);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
