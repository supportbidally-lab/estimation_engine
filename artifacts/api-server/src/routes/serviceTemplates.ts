import { Router, type Request, type Response } from "express";
import { db, serviceTemplatesTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

export const serviceTemplatesRouter = Router();

const SERVICE_TYPES = [
  {
    type: "takeoff",
    label: "Online Takeoff",
    description: "Quantity extraction and measurement reports from drawings",
    defaultSections: [
      { id: "header", title: "Report Header", enabled: true, order: 1, content: "", type: "header" },
      { id: "summary", title: "Quantity Summary", enabled: true, order: 2, content: "", type: "summary" },
      { id: "breakdown", title: "Item Breakdown", enabled: true, order: 3, content: "", type: "breakdown" },
      { id: "measurements", title: "Measurements Table", enabled: true, order: 4, content: "", type: "measurements" },
      { id: "notes", title: "Notes & Assumptions", enabled: true, order: 5, content: "", type: "notes" },
    ],
  },
  {
    type: "scope",
    label: "Scope of Work",
    description: "Detailed scope breakdown with inclusions and exclusions",
    defaultSections: [
      { id: "header", title: "Document Header", enabled: true, order: 1, content: "", type: "header" },
      { id: "overview", title: "Project Overview", enabled: true, order: 2, content: "", type: "overview" },
      { id: "inclusions", title: "Scope Inclusions", enabled: true, order: 3, content: "", type: "inclusions" },
      { id: "exclusions", title: "Scope Exclusions", enabled: true, order: 4, content: "", type: "exclusions" },
      { id: "assumptions", title: "Assumptions & Conditions", enabled: true, order: 5, content: "", type: "assumptions" },
      { id: "deliverables", title: "Deliverables", enabled: true, order: 6, content: "", type: "deliverables" },
    ],
  },
  {
    type: "rfi",
    label: "RFI Log",
    description: "Requests for information generated from drawing analysis",
    defaultSections: [
      { id: "header", title: "RFI Header", enabled: true, order: 1, content: "", type: "header" },
      { id: "log-table", title: "RFI Log Table", enabled: true, order: 2, content: "", type: "log-table" },
      { id: "priority", title: "Priority Items", enabled: true, order: 3, content: "", type: "priority" },
      { id: "details", title: "RFI Details", enabled: true, order: 4, content: "", type: "details" },
      { id: "response-tracking", title: "Response Tracking", enabled: false, order: 5, content: "", type: "response-tracking" },
    ],
  },
  {
    type: "project-report",
    label: "Project Intelligence Report",
    description: "Executive summary with cost analysis and risk flags",
    defaultSections: [
      { id: "cover", title: "Cover Page", enabled: true, order: 1, content: "", type: "cover" },
      { id: "executive-summary", title: "Executive Summary", enabled: true, order: 2, content: "", type: "executive-summary" },
      { id: "cost-analysis", title: "Cost Analysis", enabled: true, order: 3, content: "", type: "cost-analysis" },
      { id: "risk-summary", title: "Risk Summary", enabled: true, order: 4, content: "", type: "risk-summary" },
      { id: "recommendations", title: "Recommendations", enabled: true, order: 5, content: "", type: "recommendations" },
      { id: "appendix", title: "Appendix", enabled: false, order: 6, content: "", type: "appendix" },
    ],
  },
  {
    type: "bid",
    label: "Bid Document",
    description: "Complete bid proposal with pricing, scope, and terms",
    defaultSections: [
      { id: "cover", title: "Cover Page", enabled: true, order: 1, content: "", type: "cover" },
      { id: "executive-summary", title: "Executive Summary", enabled: true, order: 2, content: "", type: "executive-summary" },
      { id: "scope", title: "Scope of Work", enabled: true, order: 3, content: "", type: "scope" },
      { id: "pricing", title: "Pricing Table", enabled: true, order: 4, content: "", type: "pricing" },
      { id: "timeline", title: "Project Timeline", enabled: true, order: 5, content: "", type: "timeline" },
      { id: "exclusions", title: "Exclusions", enabled: true, order: 6, content: "", type: "exclusions" },
      { id: "terms", title: "Terms & Conditions", enabled: true, order: 7, content: "", type: "terms" },
      { id: "qualifications", title: "Company Qualifications", enabled: false, order: 8, content: "", type: "qualifications" },
    ],
  },
  {
    type: "risk",
    label: "Risk Analysis",
    description: "Risk identification with severity assessment and mitigation strategies",
    defaultSections: [
      { id: "header", title: "Report Header", enabled: true, order: 1, content: "", type: "header" },
      { id: "risk-matrix", title: "Risk Matrix", enabled: true, order: 2, content: "", type: "risk-matrix" },
      { id: "risk-details", title: "Risk Detail Cards", enabled: true, order: 3, content: "", type: "risk-details" },
      { id: "mitigation", title: "Mitigation Strategies", enabled: true, order: 4, content: "", type: "mitigation" },
      { id: "contingency", title: "Contingency Recommendations", enabled: true, order: 5, content: "", type: "contingency" },
    ],
  },
];

const THEMES = [
  { id: "professional", name: "Professional", colors: { primary: "#1a365d", accent: "#c8a951", bg: "#ffffff" } },
  { id: "modern", name: "Modern", colors: { primary: "#0f172a", accent: "#3b82f6", bg: "#f8fafc" } },
  { id: "classic", name: "Classic", colors: { primary: "#1c1917", accent: "#78716c", bg: "#fafaf9" } },
  { id: "minimal", name: "Minimal", colors: { primary: "#18181b", accent: "#a1a1aa", bg: "#ffffff" } },
  { id: "corporate", name: "Corporate", colors: { primary: "#172554", accent: "#1d4ed8", bg: "#eff6ff" } },
];

const DEFAULT_VISIBILITY = {
  showCompanyLogo: true,
  showCompanyName: true,
  showProjectName: true,
  showDate: true,
  showRefNumber: true,
  showClientInfo: true,
  showPageNumbers: true,
  showWatermark: false,
  showConfidentialNotice: false,
  customVisibility: [],
};

serviceTemplatesRouter.get("/service-types", async (_req: Request, res: Response) => {
  res.json({
    data: SERVICE_TYPES.map(s => ({
      type: s.type,
      label: s.label,
      description: s.description,
      defaultSectionCount: s.defaultSections.length,
    })),
  });
});

serviceTemplatesRouter.get("/themes", async (_req: Request, res: Response) => {
  res.json({ data: THEMES });
});

serviceTemplatesRouter.get("/defaults/:serviceType", async (req: Request, res: Response) => {
  const service = SERVICE_TYPES.find(s => s.type === req.params.serviceType);
  if (!service) {
    res.status(404).json({ error: "Unknown service type" });
    return;
  }
  res.json({
    data: {
      sections: service.defaultSections,
      visibility: DEFAULT_VISIBILITY,
    },
  });
});

serviceTemplatesRouter.get("/", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const serviceType = req.query.serviceType as string | undefined;
  const conditions = [eq(serviceTemplatesTable.userId, req.user.id)];
  if (serviceType) conditions.push(eq(serviceTemplatesTable.serviceType, serviceType));

  const templates = await db
    .select({
      id: serviceTemplatesTable.id,
      serviceType: serviceTemplatesTable.serviceType,
      name: serviceTemplatesTable.name,
      description: serviceTemplatesTable.description,
      theme: serviceTemplatesTable.theme,
      sections: serviceTemplatesTable.sections,
      visibility: serviceTemplatesTable.visibility,
      isUploaded: serviceTemplatesTable.isUploaded,
      uploadedFileName: serviceTemplatesTable.uploadedFileName,
      isDefault: serviceTemplatesTable.isDefault,
      createdAt: serviceTemplatesTable.createdAt,
      updatedAt: serviceTemplatesTable.updatedAt,
    })
    .from(serviceTemplatesTable)
    .where(and(...conditions))
    .orderBy(desc(serviceTemplatesTable.isDefault), desc(serviceTemplatesTable.updatedAt));

  res.json({ data: templates });
});

const VALID_SERVICE_TYPES = SERVICE_TYPES.map(s => s.type);
const VALID_THEMES = [...THEMES.map(t => t.id), "custom"];
const MAX_NAME_LENGTH = 200;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

serviceTemplatesRouter.post("/", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
  const { serviceType, name, description, theme, sections, visibility, isDefault } = req.body;

  if (!serviceType || !name || typeof name !== 'string' || name.length > MAX_NAME_LENGTH) {
    res.status(400).json({ error: "Service type and a valid name are required" });
    return;
  }

  if (!VALID_SERVICE_TYPES.includes(serviceType)) {
    res.status(400).json({ error: "Invalid service type" });
    return;
  }

  if (theme && !VALID_THEMES.includes(theme)) {
    res.status(400).json({ error: "Invalid theme" });
    return;
  }

  const service = SERVICE_TYPES.find(s => s.type === serviceType)!;

  if (isDefault) {
    await db
      .update(serviceTemplatesTable)
      .set({ isDefault: false })
      .where(and(
        eq(serviceTemplatesTable.userId, req.user.id),
        eq(serviceTemplatesTable.serviceType, serviceType)
      ));
  }

  const [template] = await db
    .insert(serviceTemplatesTable)
    .values({
      userId: req.user.id,
      serviceType,
      name: name.trim(),
      description: description ? String(description).slice(0, 500) : null,
      theme: theme || "professional",
      sections: Array.isArray(sections) ? sections : service.defaultSections,
      visibility: (visibility && typeof visibility === 'object') ? visibility : DEFAULT_VISIBILITY,
      isDefault: isDefault || false,
    })
    .returning();

  res.status(201).json({ data: template });
  } catch (err: any) {
    res.status(500).json({ error: "Failed to create template" });
  }
});

serviceTemplatesRouter.post("/upload", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
  const { serviceType, name, description, fileName, fileData, isDefault } = req.body;

  if (!serviceType || !name || !fileData || typeof name !== 'string' || name.length > MAX_NAME_LENGTH) {
    res.status(400).json({ error: "Service type, name, and file data are required" });
    return;
  }

  if (!VALID_SERVICE_TYPES.includes(serviceType)) {
    res.status(400).json({ error: "Invalid service type" });
    return;
  }

  if (typeof fileData === 'string' && fileData.length > MAX_FILE_SIZE) {
    res.status(400).json({ error: "File too large (max 5MB)" });
    return;
  }

  const service = SERVICE_TYPES.find(s => s.type === serviceType)!;

  if (isDefault) {
    await db
      .update(serviceTemplatesTable)
      .set({ isDefault: false })
      .where(and(
        eq(serviceTemplatesTable.userId, req.user.id),
        eq(serviceTemplatesTable.serviceType, serviceType)
      ));
  }

  const [template] = await db
    .insert(serviceTemplatesTable)
    .values({
      userId: req.user.id,
      serviceType,
      name: name.trim(),
      description: description ? String(description).slice(0, 500) : null,
      theme: "custom",
      sections: service.defaultSections,
      visibility: { ...DEFAULT_VISIBILITY },
      isUploaded: true,
      uploadedFileName: fileName ? String(fileName).slice(0, 255) : null,
      uploadedFileData: fileData,
      isDefault: isDefault || false,
    })
    .returning();

  res.status(201).json({ data: template });
  } catch (err: any) {
    res.status(500).json({ error: "Failed to upload template" });
  }
});

serviceTemplatesRouter.put("/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const [existing] = await db
      .select()
      .from(serviceTemplatesTable)
      .where(and(
        eq(serviceTemplatesTable.id, Number(req.params.id)),
        eq(serviceTemplatesTable.userId, req.user.id)
      ));

    if (!existing) {
      res.status(404).json({ error: "Template not found" });
      return;
    }

    const { name, description, theme, sections, visibility, isDefault } = req.body;

    if (name !== undefined && (typeof name !== 'string' || name.length > MAX_NAME_LENGTH)) {
      res.status(400).json({ error: "Invalid name" });
      return;
    }
    if (theme !== undefined && !VALID_THEMES.includes(theme)) {
      res.status(400).json({ error: "Invalid theme" });
      return;
    }

    if (isDefault) {
      await db
        .update(serviceTemplatesTable)
        .set({ isDefault: false })
        .where(and(
          eq(serviceTemplatesTable.userId, req.user.id),
          eq(serviceTemplatesTable.serviceType, existing.serviceType)
        ));
    }

    const [updated] = await db
      .update(serviceTemplatesTable)
      .set({
        ...(name !== undefined && { name: name.trim() }),
        ...(description !== undefined && { description: description ? String(description).slice(0, 500) : null }),
        ...(theme !== undefined && { theme }),
        ...(sections !== undefined && Array.isArray(sections) && { sections }),
        ...(visibility !== undefined && typeof visibility === 'object' && { visibility }),
        ...(isDefault !== undefined && { isDefault }),
      })
      .where(eq(serviceTemplatesTable.id, Number(req.params.id)))
      .returning();

    res.json({ data: updated });
  } catch (err: any) {
    res.status(500).json({ error: "Failed to update template" });
  }
});

serviceTemplatesRouter.delete("/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const [existing] = await db
      .select()
      .from(serviceTemplatesTable)
      .where(and(
        eq(serviceTemplatesTable.id, Number(req.params.id)),
        eq(serviceTemplatesTable.userId, req.user.id)
      ));

    if (!existing) {
      res.status(404).json({ error: "Template not found" });
      return;
    }

    await db.delete(serviceTemplatesTable).where(eq(serviceTemplatesTable.id, Number(req.params.id)));
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: "Failed to delete template" });
  }
});

serviceTemplatesRouter.post("/:id/duplicate", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const [existing] = await db
      .select()
      .from(serviceTemplatesTable)
      .where(and(
        eq(serviceTemplatesTable.id, Number(req.params.id)),
        eq(serviceTemplatesTable.userId, req.user.id)
      ));

    if (!existing) {
      res.status(404).json({ error: "Template not found" });
      return;
    }

    const [duplicate] = await db
      .insert(serviceTemplatesTable)
      .values({
        userId: req.user.id,
        serviceType: existing.serviceType,
        name: `${existing.name} (Copy)`.slice(0, MAX_NAME_LENGTH),
        description: existing.description,
        theme: existing.theme,
        sections: existing.sections,
        visibility: existing.visibility,
        isUploaded: existing.isUploaded,
        uploadedFileName: existing.uploadedFileName,
        uploadedFileData: existing.uploadedFileData,
        isDefault: false,
      })
      .returning();

    res.status(201).json({ data: duplicate });
  } catch (err: any) {
    res.status(500).json({ error: "Failed to duplicate template" });
  }
});
