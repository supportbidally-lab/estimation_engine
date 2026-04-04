import { Router } from "express";
import {
  db,
  estimatorProfilesTable,
  portfolioItemsTable,
  estimatorJobsTable,
  jobApplicationsTable,
} from "@workspace/db";
import { eq, desc, and, sql } from "drizzle-orm";

export const estimatorMarketplaceRouter = Router();

function requireAuth(req: any, res: any, next: any) {
  if (!req.isAuthenticated || !req.isAuthenticated()) {
    return res.status(401).json({ error: "Authentication required" });
  }
  next();
}

estimatorMarketplaceRouter.get("/profile", requireAuth, async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const [profile] = await db
      .select()
      .from(estimatorProfilesTable)
      .where(eq(estimatorProfilesTable.userId, userId))
      .limit(1);
    if (!profile) return res.json({ profile: null });
    const portfolio = await db
      .select()
      .from(portfolioItemsTable)
      .where(eq(portfolioItemsTable.estimatorProfileId, profile.id))
      .orderBy(portfolioItemsTable.sortOrder);
    res.json({ profile, portfolio });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

estimatorMarketplaceRouter.post("/profile", requireAuth, async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const data = req.body;
    const [existing] = await db
      .select()
      .from(estimatorProfilesTable)
      .where(eq(estimatorProfilesTable.userId, userId))
      .limit(1);

    const profileData = {
      displayName: data.displayName,
      headline: data.headline || null,
      bio: data.bio || null,
      avatarUrl: data.avatarUrl || null,
      city: data.city || null,
      state: data.state || null,
      country: data.country || "US",
      hourlyRate: data.hourlyRate ? parseInt(data.hourlyRate) : null,
      yearsExperience: data.yearsExperience ? parseInt(data.yearsExperience) : null,
      availability: data.availability || "available",
      specialties: data.specialties || [],
      certifications: data.certifications || [],
      software: data.software || [],
      projectTypes: data.projectTypes || [],
      languages: data.languages || ["English"],
      linkedinUrl: data.linkedinUrl || null,
      websiteUrl: data.websiteUrl || null,
      profileComplete: Boolean(data.displayName && data.bio && data.specialties?.length > 0),
    };

    if (existing) {
      const [updated] = await db
        .update(estimatorProfilesTable)
        .set(profileData)
        .where(eq(estimatorProfilesTable.userId, userId))
        .returning();
      return res.json({ profile: updated });
    }

    const [created] = await db
      .insert(estimatorProfilesTable)
      .values({ ...profileData, userId })
      .returning();
    res.json({ profile: created });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

estimatorMarketplaceRouter.get("/portfolio", requireAuth, async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const [profile] = await db
      .select()
      .from(estimatorProfilesTable)
      .where(eq(estimatorProfilesTable.userId, userId))
      .limit(1);
    if (!profile) return res.json({ items: [] });
    const items = await db
      .select()
      .from(portfolioItemsTable)
      .where(eq(portfolioItemsTable.estimatorProfileId, profile.id))
      .orderBy(portfolioItemsTable.sortOrder);
    res.json({ items });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

estimatorMarketplaceRouter.post("/portfolio", requireAuth, async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const [profile] = await db
      .select()
      .from(estimatorProfilesTable)
      .where(eq(estimatorProfilesTable.userId, userId))
      .limit(1);
    if (!profile) return res.status(400).json({ error: "Create a profile first" });

    const data = req.body;
    const [item] = await db
      .insert(portfolioItemsTable)
      .values({
        estimatorProfileId: profile.id,
        title: data.title,
        description: data.description || null,
        projectType: data.projectType || null,
        projectValue: data.projectValue ? parseInt(data.projectValue) : null,
        completionYear: data.completionYear ? parseInt(data.completionYear) : null,
        clientName: data.clientName || null,
        location: data.location || null,
        role: data.role || null,
        duration: data.duration || null,
        imageUrls: data.imageUrls || [],
        tags: data.tags || [],
        featured: data.featured || false,
        sortOrder: data.sortOrder || 0,
      })
      .returning();
    res.json({ item });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

estimatorMarketplaceRouter.put("/portfolio/:id", requireAuth, async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const itemId = parseInt(req.params.id);
    const [profile] = await db
      .select()
      .from(estimatorProfilesTable)
      .where(eq(estimatorProfilesTable.userId, userId))
      .limit(1);
    if (!profile) return res.status(403).json({ error: "No profile" });

    const data = req.body;
    const [updated] = await db
      .update(portfolioItemsTable)
      .set({
        title: data.title,
        description: data.description || null,
        projectType: data.projectType || null,
        projectValue: data.projectValue ? parseInt(data.projectValue) : null,
        completionYear: data.completionYear ? parseInt(data.completionYear) : null,
        clientName: data.clientName || null,
        location: data.location || null,
        role: data.role || null,
        duration: data.duration || null,
        imageUrls: data.imageUrls || [],
        tags: data.tags || [],
        featured: data.featured || false,
      })
      .where(and(
        eq(portfolioItemsTable.id, itemId),
        eq(portfolioItemsTable.estimatorProfileId, profile.id),
      ))
      .returning();
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json({ item: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

estimatorMarketplaceRouter.delete("/portfolio/:id", requireAuth, async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const itemId = parseInt(req.params.id);
    const [profile] = await db
      .select()
      .from(estimatorProfilesTable)
      .where(eq(estimatorProfilesTable.userId, userId))
      .limit(1);
    if (!profile) return res.status(403).json({ error: "No profile" });

    await db
      .delete(portfolioItemsTable)
      .where(and(
        eq(portfolioItemsTable.id, itemId),
        eq(portfolioItemsTable.estimatorProfileId, profile.id),
      ));
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

estimatorMarketplaceRouter.get("/jobs", requireAuth, async (req, res) => {
  try {
    const jobs = await db
      .select()
      .from(estimatorJobsTable)
      .where(eq(estimatorJobsTable.status, "open"))
      .orderBy(desc(estimatorJobsTable.createdAt));
    res.json({ jobs });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

estimatorMarketplaceRouter.get("/jobs/:id", requireAuth, async (req, res) => {
  try {
    const jobId = parseInt(req.params.id);
    const [job] = await db
      .select()
      .from(estimatorJobsTable)
      .where(eq(estimatorJobsTable.id, jobId))
      .limit(1);
    if (!job) return res.status(404).json({ error: "Job not found" });
    res.json({ job });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

estimatorMarketplaceRouter.post("/jobs/:id/apply", requireAuth, async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const jobId = parseInt(req.params.id);
    const [profile] = await db
      .select()
      .from(estimatorProfilesTable)
      .where(eq(estimatorProfilesTable.userId, userId))
      .limit(1);
    if (!profile) return res.status(400).json({ error: "Create a profile first" });

    const data = req.body;
    const [application] = await db
      .insert(jobApplicationsTable)
      .values({
        jobId,
        estimatorProfileId: profile.id,
        coverLetter: data.coverLetter || null,
        proposedRate: data.proposedRate ? parseInt(data.proposedRate) : null,
        proposedTimeline: data.proposedTimeline || null,
      })
      .returning();

    await db
      .update(estimatorJobsTable)
      .set({ applicantCount: sql`applicant_count + 1` })
      .where(eq(estimatorJobsTable.id, jobId));

    res.json({ application });
  } catch (err: any) {
    if (err.message?.includes("unique") || err.message?.includes("duplicate")) {
      return res.status(409).json({ error: "You have already applied to this job" });
    }
    res.status(500).json({ error: err.message });
  }
});

estimatorMarketplaceRouter.get("/my-applications", requireAuth, async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const [profile] = await db
      .select()
      .from(estimatorProfilesTable)
      .where(eq(estimatorProfilesTable.userId, userId))
      .limit(1);
    if (!profile) return res.json({ applications: [] });

    const applications = await db
      .select({
        application: jobApplicationsTable,
        job: estimatorJobsTable,
      })
      .from(jobApplicationsTable)
      .innerJoin(estimatorJobsTable, eq(jobApplicationsTable.jobId, estimatorJobsTable.id))
      .where(eq(jobApplicationsTable.estimatorProfileId, profile.id))
      .orderBy(desc(jobApplicationsTable.createdAt));
    res.json({ applications });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
