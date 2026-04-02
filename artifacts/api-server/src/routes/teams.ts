import { Router, type IRouter, type Request, type Response } from "express";
import { db, teamsTable, teamMembersTable, teamInvitationsTable, usersTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import crypto from "crypto";

const router: IRouter = Router();

const ROLE_PERMISSIONS: Record<string, Record<string, boolean>> = {
  owner: {
    manage_team: true,
    manage_billing: true,
    manage_members: true,
    invite_members: true,
    remove_members: true,
    assign_roles: true,
    create_projects: true,
    edit_projects: true,
    view_projects: true,
    delete_projects: true,
    run_estimates: true,
    download_reports: true,
    manage_templates: true,
    view_analytics: true,
    manage_settings: true,
  },
  admin: {
    manage_team: false,
    manage_billing: false,
    manage_members: true,
    invite_members: true,
    remove_members: true,
    assign_roles: true,
    create_projects: true,
    edit_projects: true,
    view_projects: true,
    delete_projects: true,
    run_estimates: true,
    download_reports: true,
    manage_templates: true,
    view_analytics: true,
    manage_settings: false,
  },
  estimator: {
    manage_team: false,
    manage_billing: false,
    manage_members: false,
    invite_members: false,
    remove_members: false,
    assign_roles: false,
    create_projects: true,
    edit_projects: true,
    view_projects: true,
    delete_projects: false,
    run_estimates: true,
    download_reports: true,
    manage_templates: false,
    view_analytics: true,
    manage_settings: false,
  },
  viewer: {
    manage_team: false,
    manage_billing: false,
    manage_members: false,
    invite_members: false,
    remove_members: false,
    assign_roles: false,
    create_projects: false,
    edit_projects: false,
    view_projects: true,
    delete_projects: false,
    run_estimates: false,
    download_reports: true,
    manage_templates: false,
    view_analytics: false,
    manage_settings: false,
  },
};

const VALID_ROLES = ["owner", "admin", "estimator", "viewer"];

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .substring(0, 60);
}

router.get("/roles", (_req: Request, res: Response) => {
  const roles = VALID_ROLES.map(role => ({
    role,
    label: role.charAt(0).toUpperCase() + role.slice(1),
    permissions: ROLE_PERMISSIONS[role],
    description: {
      owner: "Full access to all team features, billing, and settings",
      admin: "Manage members, projects, and templates. Cannot change billing or team settings",
      estimator: "Create and run estimates, edit projects, download reports",
      viewer: "View-only access to projects and download reports",
    }[role],
  }));
  res.json({ data: roles });
});

router.get("/", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user!.id;

  const ownedTeams = await db
    .select()
    .from(teamsTable)
    .where(eq(teamsTable.ownerId, userId))
    .orderBy(desc(teamsTable.createdAt));

  const memberships = await db
    .select({
      team: teamsTable,
      membership: teamMembersTable,
    })
    .from(teamMembersTable)
    .innerJoin(teamsTable, eq(teamMembersTable.teamId, teamsTable.id))
    .where(eq(teamMembersTable.userId, userId))
    .orderBy(desc(teamMembersTable.createdAt));

  const teams = [
    ...ownedTeams.map(t => ({ ...t, userRole: "owner" as const })),
    ...memberships
      .filter(m => !ownedTeams.some(o => o.id === m.team.id))
      .map(m => ({ ...m.team, userRole: m.membership.role })),
  ];

  res.json({ data: teams });
});

router.post("/", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user!.id;
  const { name, description } = req.body;

  if (!name || typeof name !== "string" || name.trim().length < 2) {
    res.status(400).json({ error: "Team name must be at least 2 characters" });
    return;
  }

  let slug = slugify(name.trim());
  const existing = await db.select().from(teamsTable).where(eq(teamsTable.slug, slug));
  if (existing.length > 0) {
    slug = `${slug}-${crypto.randomBytes(3).toString("hex")}`;
  }

  const [team] = await db.insert(teamsTable).values({
    name: name.trim(),
    slug,
    ownerId: userId,
    description: description?.trim() || null,
  }).returning();

  await db.insert(teamMembersTable).values({
    teamId: team.id,
    userId,
    role: "owner",
    permissions: ROLE_PERMISSIONS.owner,
    addedBy: userId,
  });

  res.status(201).json({ data: team });
});

router.get("/:teamId", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user!.id;
  const teamId = parseInt(req.params.teamId);
  if (isNaN(teamId)) {
    res.status(400).json({ error: "Invalid team ID" });
    return;
  }

  const [team] = await db.select().from(teamsTable).where(eq(teamsTable.id, teamId));
  if (!team) {
    res.status(404).json({ error: "Team not found" });
    return;
  }

  const [membership] = await db
    .select()
    .from(teamMembersTable)
    .where(and(eq(teamMembersTable.teamId, teamId), eq(teamMembersTable.userId, userId)));

  if (!membership) {
    res.status(403).json({ error: "You are not a member of this team" });
    return;
  }

  res.json({ data: { ...team, userRole: membership.role, userPermissions: membership.permissions } });
});

router.put("/:teamId", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user!.id;
  const teamId = parseInt(req.params.teamId);
  if (isNaN(teamId)) {
    res.status(400).json({ error: "Invalid team ID" });
    return;
  }

  const [membership] = await db
    .select()
    .from(teamMembersTable)
    .where(and(eq(teamMembersTable.teamId, teamId), eq(teamMembersTable.userId, userId)));

  if (!membership || !hasPermission(membership, "manage_team")) {
    res.status(403).json({ error: "Only the team owner can update team settings" });
    return;
  }

  const { name, description, maxMembers } = req.body;
  const updates: Record<string, unknown> = {};
  if (name && typeof name === "string") updates.name = name.trim();
  if (description !== undefined) updates.description = description?.trim() || null;
  if (maxMembers && typeof maxMembers === "number" && maxMembers >= 1) updates.maxMembers = maxMembers;

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "No valid fields to update" });
    return;
  }

  const [updated] = await db
    .update(teamsTable)
    .set(updates)
    .where(eq(teamsTable.id, teamId))
    .returning();

  res.json({ data: updated });
});

router.delete("/:teamId", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user!.id;
  const teamId = parseInt(req.params.teamId);
  if (isNaN(teamId)) {
    res.status(400).json({ error: "Invalid team ID" });
    return;
  }

  const [team] = await db.select().from(teamsTable).where(eq(teamsTable.id, teamId));
  if (!team || team.ownerId !== userId) {
    res.status(403).json({ error: "Only the team owner can delete the team" });
    return;
  }

  await db.delete(teamsTable).where(eq(teamsTable.id, teamId));
  res.json({ message: "Team deleted" });
});

router.get("/:teamId/members", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user!.id;
  const teamId = parseInt(req.params.teamId);
  if (isNaN(teamId)) {
    res.status(400).json({ error: "Invalid team ID" });
    return;
  }

  const [callerMembership] = await db
    .select()
    .from(teamMembersTable)
    .where(and(eq(teamMembersTable.teamId, teamId), eq(teamMembersTable.userId, userId)));

  if (!callerMembership) {
    res.status(403).json({ error: "You are not a member of this team" });
    return;
  }

  const members = await db
    .select({
      id: teamMembersTable.id,
      userId: teamMembersTable.userId,
      role: teamMembersTable.role,
      permissions: teamMembersTable.permissions,
      createdAt: teamMembersTable.createdAt,
      email: usersTable.email,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      profileImageUrl: usersTable.profileImageUrl,
    })
    .from(teamMembersTable)
    .innerJoin(usersTable, eq(teamMembersTable.userId, usersTable.id))
    .where(eq(teamMembersTable.teamId, teamId))
    .orderBy(teamMembersTable.createdAt);

  res.json({ data: members });
});

router.put("/:teamId/members/:memberId/role", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user!.id;
  const teamId = parseInt(req.params.teamId);
  const memberId = parseInt(req.params.memberId);
  if (isNaN(teamId) || isNaN(memberId)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [callerMembership] = await db
    .select()
    .from(teamMembersTable)
    .where(and(eq(teamMembersTable.teamId, teamId), eq(teamMembersTable.userId, userId)));

  if (!callerMembership || !hasPermission(callerMembership, "assign_roles")) {
    res.status(403).json({ error: "You don't have permission to assign roles" });
    return;
  }

  const { role } = req.body;
  if (!role || !VALID_ROLES.includes(role)) {
    res.status(400).json({ error: `Invalid role. Must be one of: ${VALID_ROLES.join(", ")}` });
    return;
  }

  const [target] = await db
    .select()
    .from(teamMembersTable)
    .where(and(eq(teamMembersTable.id, memberId), eq(teamMembersTable.teamId, teamId)));

  if (!target) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  if (target.role === "owner" && callerMembership.role !== "owner") {
    res.status(403).json({ error: "Cannot change the owner's role" });
    return;
  }

  if (role === "owner") {
    res.status(400).json({ error: "Cannot assign owner role. Use transfer ownership instead" });
    return;
  }

  const [updated] = await db
    .update(teamMembersTable)
    .set({ role, permissions: ROLE_PERMISSIONS[role] })
    .where(eq(teamMembersTable.id, memberId))
    .returning();

  res.json({ data: updated });
});

router.put("/:teamId/members/:memberId/permissions", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user!.id;
  const teamId = parseInt(req.params.teamId);
  const memberId = parseInt(req.params.memberId);
  if (isNaN(teamId) || isNaN(memberId)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [callerMembership] = await db
    .select()
    .from(teamMembersTable)
    .where(and(eq(teamMembersTable.teamId, teamId), eq(teamMembersTable.userId, userId)));

  if (!callerMembership || !hasPermission(callerMembership, "assign_roles")) {
    res.status(403).json({ error: "You don't have permission to modify permissions" });
    return;
  }

  const { permissions } = req.body;
  if (!permissions || typeof permissions !== "object") {
    res.status(400).json({ error: "Permissions must be an object" });
    return;
  }

  const [target] = await db
    .select()
    .from(teamMembersTable)
    .where(and(eq(teamMembersTable.id, memberId), eq(teamMembersTable.teamId, teamId)));

  if (!target) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  if (target.role === "owner") {
    res.status(403).json({ error: "Cannot modify owner permissions" });
    return;
  }

  const OWNER_ONLY_PERMS = new Set(["manage_team", "manage_billing", "manage_settings"]);

  const validPermissions: Record<string, boolean> = {};
  for (const [key, val] of Object.entries(permissions)) {
    if (key in ROLE_PERMISSIONS.owner && typeof val === "boolean") {
      if (OWNER_ONLY_PERMS.has(key) && callerMembership.role !== "owner") {
        continue;
      }
      validPermissions[key] = val;
    }
  }

  const merged = { ...ROLE_PERMISSIONS[target.role], ...validPermissions };

  const [updated] = await db
    .update(teamMembersTable)
    .set({ permissions: merged })
    .where(eq(teamMembersTable.id, memberId))
    .returning();

  res.json({ data: updated });
});

router.delete("/:teamId/members/:memberId", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user!.id;
  const teamId = parseInt(req.params.teamId);
  const memberId = parseInt(req.params.memberId);
  if (isNaN(teamId) || isNaN(memberId)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [callerMembership] = await db
    .select()
    .from(teamMembersTable)
    .where(and(eq(teamMembersTable.teamId, teamId), eq(teamMembersTable.userId, userId)));

  const [target] = await db
    .select()
    .from(teamMembersTable)
    .where(and(eq(teamMembersTable.id, memberId), eq(teamMembersTable.teamId, teamId)));

  if (!target) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  const isSelf = target.userId === userId;
  if (!isSelf && (!callerMembership || !hasPermission(callerMembership, "remove_members"))) {
    res.status(403).json({ error: "You don't have permission to remove members" });
    return;
  }

  if (target.role === "owner") {
    res.status(403).json({ error: "Cannot remove the team owner" });
    return;
  }

  await db.delete(teamMembersTable).where(eq(teamMembersTable.id, memberId));
  res.json({ message: "Member removed" });
});

router.get("/:teamId/invitations", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user!.id;
  const teamId = parseInt(req.params.teamId);
  if (isNaN(teamId)) {
    res.status(400).json({ error: "Invalid team ID" });
    return;
  }

  const [callerMembership] = await db
    .select()
    .from(teamMembersTable)
    .where(and(eq(teamMembersTable.teamId, teamId), eq(teamMembersTable.userId, userId)));

  if (!callerMembership) {
    res.status(403).json({ error: "You are not a member of this team" });
    return;
  }

  const invitations = await db
    .select({
      id: teamInvitationsTable.id,
      email: teamInvitationsTable.email,
      role: teamInvitationsTable.role,
      status: teamInvitationsTable.status,
      expiresAt: teamInvitationsTable.expiresAt,
      createdAt: teamInvitationsTable.createdAt,
      inviterFirstName: usersTable.firstName,
      inviterLastName: usersTable.lastName,
    })
    .from(teamInvitationsTable)
    .innerJoin(usersTable, eq(teamInvitationsTable.invitedBy, usersTable.id))
    .where(eq(teamInvitationsTable.teamId, teamId))
    .orderBy(desc(teamInvitationsTable.createdAt));

  res.json({ data: invitations });
});

router.post("/:teamId/invitations", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user!.id;
  const teamId = parseInt(req.params.teamId);
  if (isNaN(teamId)) {
    res.status(400).json({ error: "Invalid team ID" });
    return;
  }

  const [callerMembership] = await db
    .select()
    .from(teamMembersTable)
    .where(and(eq(teamMembersTable.teamId, teamId), eq(teamMembersTable.userId, userId)));

  if (!callerMembership || !hasPermission(callerMembership, "invite_members")) {
    res.status(403).json({ error: "You don't have permission to invite members" });
    return;
  }

  const { email, role } = req.body;
  if (!email || typeof email !== "string" || !email.includes("@")) {
    res.status(400).json({ error: "Valid email is required" });
    return;
  }

  const assignRole = role && VALID_ROLES.includes(role) && role !== "owner" ? role : "viewer";

  const [team] = await db.select().from(teamsTable).where(eq(teamsTable.id, teamId));
  if (!team) {
    res.status(404).json({ error: "Team not found" });
    return;
  }

  const currentMembers = await db
    .select()
    .from(teamMembersTable)
    .where(eq(teamMembersTable.teamId, teamId));

  if (currentMembers.length >= team.maxMembers) {
    res.status(400).json({ error: `Team has reached the maximum of ${team.maxMembers} members` });
    return;
  }

  const existingUser = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase()));
  if (existingUser.length > 0) {
    const alreadyMember = currentMembers.find(m => m.userId === existingUser[0].id);
    if (alreadyMember) {
      res.status(400).json({ error: "This user is already a team member" });
      return;
    }
  }

  const pendingInvites = await db
    .select()
    .from(teamInvitationsTable)
    .where(and(
      eq(teamInvitationsTable.teamId, teamId),
      eq(teamInvitationsTable.email, email.toLowerCase()),
      eq(teamInvitationsTable.status, "pending"),
    ));

  if (pendingInvites.length > 0) {
    res.status(400).json({ error: "An invitation has already been sent to this email" });
    return;
  }

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const [invitation] = await db.insert(teamInvitationsTable).values({
    teamId,
    email: email.toLowerCase(),
    role: assignRole,
    token,
    invitedBy: userId,
    expiresAt,
  }).returning();

  res.status(201).json({ data: invitation });
});

router.post("/invitations/:token/accept", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user!.id;
  const { token } = req.params;

  const [invitation] = await db
    .select()
    .from(teamInvitationsTable)
    .where(eq(teamInvitationsTable.token, token));

  if (!invitation) {
    res.status(404).json({ error: "Invitation not found" });
    return;
  }

  if (invitation.status !== "pending") {
    res.status(400).json({ error: `Invitation has already been ${invitation.status}` });
    return;
  }

  if (new Date() > invitation.expiresAt) {
    await db.update(teamInvitationsTable).set({ status: "expired" }).where(eq(teamInvitationsTable.id, invitation.id));
    res.status(400).json({ error: "Invitation has expired" });
    return;
  }

  const user = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (user.length === 0 || user[0].email?.toLowerCase() !== invitation.email.toLowerCase()) {
    res.status(403).json({ error: "This invitation was sent to a different email address" });
    return;
  }

  const existing = await db
    .select()
    .from(teamMembersTable)
    .where(and(eq(teamMembersTable.teamId, invitation.teamId), eq(teamMembersTable.userId, userId)));

  if (existing.length > 0) {
    await db.update(teamInvitationsTable).set({ status: "accepted" }).where(eq(teamInvitationsTable.id, invitation.id));
    res.status(400).json({ error: "You are already a member of this team" });
    return;
  }

  const [team] = await db.select().from(teamsTable).where(eq(teamsTable.id, invitation.teamId));
  if (team) {
    const currentMembers = await db.select().from(teamMembersTable).where(eq(teamMembersTable.teamId, invitation.teamId));
    if (currentMembers.length >= team.maxMembers) {
      res.status(400).json({ error: `Team has reached the maximum of ${team.maxMembers} members` });
      return;
    }
  }

  await db.insert(teamMembersTable).values({
    teamId: invitation.teamId,
    userId,
    role: invitation.role,
    permissions: ROLE_PERMISSIONS[invitation.role] || ROLE_PERMISSIONS.viewer,
    addedBy: invitation.invitedBy,
  });

  await db.update(teamInvitationsTable).set({ status: "accepted" }).where(eq(teamInvitationsTable.id, invitation.id));

  res.json({ message: "Invitation accepted" });
});

router.post("/invitations/:token/decline", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user!.id;
  const { token } = req.params;

  const [invitation] = await db
    .select()
    .from(teamInvitationsTable)
    .where(eq(teamInvitationsTable.token, token));

  if (!invitation || invitation.status !== "pending") {
    res.status(404).json({ error: "Invitation not found or already processed" });
    return;
  }

  const user = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (user.length === 0 || user[0].email?.toLowerCase() !== invitation.email.toLowerCase()) {
    res.status(403).json({ error: "This invitation was sent to a different email address" });
    return;
  }

  await db.update(teamInvitationsTable).set({ status: "declined" }).where(eq(teamInvitationsTable.id, invitation.id));
  res.json({ message: "Invitation declined" });
});

router.delete("/:teamId/invitations/:invitationId", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user!.id;
  const teamId = parseInt(req.params.teamId);
  const invitationId = parseInt(req.params.invitationId);
  if (isNaN(teamId) || isNaN(invitationId)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [callerMembership] = await db
    .select()
    .from(teamMembersTable)
    .where(and(eq(teamMembersTable.teamId, teamId), eq(teamMembersTable.userId, userId)));

  if (!callerMembership || !hasPermission(callerMembership, "invite_members")) {
    res.status(403).json({ error: "You don't have permission to revoke invitations" });
    return;
  }

  await db.delete(teamInvitationsTable).where(
    and(eq(teamInvitationsTable.id, invitationId), eq(teamInvitationsTable.teamId, teamId))
  );

  res.json({ message: "Invitation revoked" });
});

function hasPermission(membership: { role: string; permissions: Record<string, boolean> | unknown }, permission: string): boolean {
  const perms = membership.permissions as Record<string, boolean> | null;
  if (perms && typeof perms === "object" && permission in perms) {
    return perms[permission] === true;
  }
  const rolePerms = ROLE_PERMISSIONS[membership.role];
  return rolePerms ? rolePerms[permission] === true : false;
}

export const teamsRouter = router;
