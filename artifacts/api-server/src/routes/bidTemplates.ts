import { Router, type Request, type Response } from "express";
import { db, bidTemplatesTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

export const bidTemplatesRouter = Router();

const THEMES = [
  {
    id: "professional",
    name: "Professional",
    description: "Clean, traditional layout with formal typography — ideal for corporate and government bids",
    colors: { primary: "#1a365d", accent: "#c8a951", bg: "#ffffff" },
  },
  {
    id: "modern",
    name: "Modern",
    description: "Sleek design with bold headers and card-based sections — great for private sector proposals",
    colors: { primary: "#0f172a", accent: "#3b82f6", bg: "#f8fafc" },
  },
  {
    id: "classic",
    name: "Classic",
    description: "Timeless, document-style format with structured tables — perfect for detailed millwork estimates",
    colors: { primary: "#1c1917", accent: "#78716c", bg: "#fafaf9" },
  },
  {
    id: "minimal",
    name: "Minimal",
    description: "Simple and clean with generous whitespace — when the numbers should speak for themselves",
    colors: { primary: "#18181b", accent: "#a1a1aa", bg: "#ffffff" },
  },
  {
    id: "corporate",
    name: "Corporate",
    description: "Enterprise-grade format with branded header/footer zones — designed for large-scale proposals",
    colors: { primary: "#172554", accent: "#1d4ed8", bg: "#eff6ff" },
  },
];

const DEFAULT_SECTIONS = [
  { id: "cover", title: "Cover Page", enabled: true, order: 1, content: "", type: "cover" as const },
  { id: "exec-summary", title: "Executive Summary", enabled: true, order: 2, content: "", type: "executive-summary" as const },
  { id: "scope", title: "Scope of Work", enabled: true, order: 3, content: "", type: "scope" as const },
  { id: "pricing", title: "Pricing Table", enabled: true, order: 4, content: "", type: "pricing-table" as const },
  { id: "timeline", title: "Project Timeline", enabled: true, order: 5, content: "", type: "timeline" as const },
  { id: "exclusions", title: "Exclusions & Clarifications", enabled: true, order: 6, content: "", type: "exclusions" as const },
  { id: "qualifications", title: "Company Qualifications", enabled: false, order: 7, content: "", type: "qualifications" as const },
  { id: "terms", title: "Terms & Conditions", enabled: true, order: 8, content: "", type: "terms" as const },
];

bidTemplatesRouter.get("/themes", async (_req: Request, res: Response) => {
  res.json({ data: THEMES });
});

bidTemplatesRouter.get("/default-sections", async (_req: Request, res: Response) => {
  res.json({ data: DEFAULT_SECTIONS });
});

bidTemplatesRouter.get("/", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const templates = await db
    .select({
      id: bidTemplatesTable.id,
      name: bidTemplatesTable.name,
      description: bidTemplatesTable.description,
      theme: bidTemplatesTable.theme,
      sections: bidTemplatesTable.sections,
      isUploaded: bidTemplatesTable.isUploaded,
      uploadedFileName: bidTemplatesTable.uploadedFileName,
      isDefault: bidTemplatesTable.isDefault,
      createdAt: bidTemplatesTable.createdAt,
      updatedAt: bidTemplatesTable.updatedAt,
    })
    .from(bidTemplatesTable)
    .where(eq(bidTemplatesTable.userId, req.user.id))
    .orderBy(desc(bidTemplatesTable.isDefault), desc(bidTemplatesTable.updatedAt));

  res.json({ data: templates });
});

bidTemplatesRouter.get("/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [template] = await db
    .select()
    .from(bidTemplatesTable)
    .where(
      and(
        eq(bidTemplatesTable.id, Number(req.params.id)),
        eq(bidTemplatesTable.userId, req.user.id)
      )
    );

  if (!template) {
    res.status(404).json({ error: "Template not found" });
    return;
  }

  res.json({ data: template });
});

bidTemplatesRouter.post("/", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { name, description, theme, sections, isDefault } = req.body;

  if (!name) {
    res.status(400).json({ error: "Name is required" });
    return;
  }

  if (isDefault) {
    await db
      .update(bidTemplatesTable)
      .set({ isDefault: false })
      .where(eq(bidTemplatesTable.userId, req.user.id));
  }

  const [template] = await db
    .insert(bidTemplatesTable)
    .values({
      userId: req.user.id,
      name,
      description: description || null,
      theme: theme || "professional",
      sections: sections || DEFAULT_SECTIONS,
      isDefault: isDefault || false,
    })
    .returning();

  res.status(201).json({ data: template });
});

bidTemplatesRouter.post("/upload", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { name, description, fileName, fileData, isDefault } = req.body;

  if (!name || !fileData) {
    res.status(400).json({ error: "Name and file data are required" });
    return;
  }

  if (isDefault) {
    await db
      .update(bidTemplatesTable)
      .set({ isDefault: false })
      .where(eq(bidTemplatesTable.userId, req.user.id));
  }

  const [template] = await db
    .insert(bidTemplatesTable)
    .values({
      userId: req.user.id,
      name,
      description: description || null,
      theme: "custom",
      sections: DEFAULT_SECTIONS,
      isUploaded: true,
      uploadedFileName: fileName || null,
      uploadedFileData: fileData,
      isDefault: isDefault || false,
    })
    .returning();

  res.status(201).json({ data: template });
});

bidTemplatesRouter.put("/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [existing] = await db
    .select()
    .from(bidTemplatesTable)
    .where(
      and(
        eq(bidTemplatesTable.id, Number(req.params.id)),
        eq(bidTemplatesTable.userId, req.user.id)
      )
    );

  if (!existing) {
    res.status(404).json({ error: "Template not found" });
    return;
  }

  const { name, description, theme, sections, isDefault } = req.body;

  if (isDefault) {
    await db
      .update(bidTemplatesTable)
      .set({ isDefault: false })
      .where(eq(bidTemplatesTable.userId, req.user.id));
  }

  const [updated] = await db
    .update(bidTemplatesTable)
    .set({
      ...(name !== undefined && { name }),
      ...(description !== undefined && { description }),
      ...(theme !== undefined && { theme }),
      ...(sections !== undefined && { sections }),
      ...(isDefault !== undefined && { isDefault }),
    })
    .where(eq(bidTemplatesTable.id, Number(req.params.id)))
    .returning();

  res.json({ data: updated });
});

bidTemplatesRouter.delete("/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [existing] = await db
    .select()
    .from(bidTemplatesTable)
    .where(
      and(
        eq(bidTemplatesTable.id, Number(req.params.id)),
        eq(bidTemplatesTable.userId, req.user.id)
      )
    );

  if (!existing) {
    res.status(404).json({ error: "Template not found" });
    return;
  }

  await db
    .delete(bidTemplatesTable)
    .where(eq(bidTemplatesTable.id, Number(req.params.id)));

  res.json({ ok: true });
});

bidTemplatesRouter.post("/:id/duplicate", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [existing] = await db
    .select()
    .from(bidTemplatesTable)
    .where(
      and(
        eq(bidTemplatesTable.id, Number(req.params.id)),
        eq(bidTemplatesTable.userId, req.user.id)
      )
    );

  if (!existing) {
    res.status(404).json({ error: "Template not found" });
    return;
  }

  const [duplicate] = await db
    .insert(bidTemplatesTable)
    .values({
      userId: req.user.id,
      name: `${existing.name} (Copy)`,
      description: existing.description,
      theme: existing.theme,
      sections: existing.sections,
      isUploaded: existing.isUploaded,
      uploadedFileName: existing.uploadedFileName,
      uploadedFileData: existing.uploadedFileData,
      isDefault: false,
    })
    .returning();

  res.status(201).json({ data: duplicate });
});
