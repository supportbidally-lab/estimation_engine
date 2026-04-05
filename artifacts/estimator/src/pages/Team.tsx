import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEOHead } from "@/components/seo/SEOHead";
import { Card, CardContent, Button, Input, Label } from "@/components/ui";
import {
  Users, Shield, Mail, Crown, UserPlus, Trash2, ChevronDown,
  CheckCircle2, XCircle, Clock, Settings, AlertCircle, Copy,
  Eye, FileText, BarChart3, DollarSign, Package, Wrench,
  PenTool, Download, Layers, UserCog, Building2, Send
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";

const BASE = import.meta.env.VITE_API_URL || "";

interface Team {
  id: number;
  name: string;
  slug: string;
  ownerId: string;
  description: string | null;
  maxMembers: number;
  userRole: string;
  createdAt: string;
}

interface Member {
  id: number;
  userId: string;
  role: string;
  permissions: Record<string, boolean>;
  createdAt: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
}

interface Invitation {
  id: number;
  email: string;
  role: string;
  status: string;
  expiresAt: string;
  createdAt: string;
  inviterFirstName: string | null;
  inviterLastName: string | null;
}

interface RoleDef {
  role: string;
  label: string;
  permissions: Record<string, boolean>;
  description: string;
}

const PERMISSION_GROUPS = [
  {
    label: "Team Management",
    icon: Users,
    permissions: [
      { key: "manage_team", label: "Manage Team Settings", icon: Settings },
      { key: "manage_billing", label: "Manage Billing", icon: DollarSign },
      { key: "manage_members", label: "Manage Members", icon: UserCog },
      { key: "invite_members", label: "Invite Members", icon: UserPlus },
      { key: "remove_members", label: "Remove Members", icon: Trash2 },
      { key: "assign_roles", label: "Assign Roles", icon: Shield },
    ],
  },
  {
    label: "Projects & Estimates",
    icon: Package,
    permissions: [
      { key: "create_projects", label: "Create Projects", icon: PenTool },
      { key: "edit_projects", label: "Edit Projects", icon: FileText },
      { key: "view_projects", label: "View Projects", icon: Eye },
      { key: "delete_projects", label: "Delete Projects", icon: Trash2 },
      { key: "run_estimates", label: "Run Estimates", icon: Layers },
      { key: "download_reports", label: "Download Reports", icon: Download },
    ],
  },
  {
    label: "Configuration",
    icon: Wrench,
    permissions: [
      { key: "manage_templates", label: "Manage Templates", icon: FileText },
      { key: "view_analytics", label: "View Analytics", icon: BarChart3 },
      { key: "manage_settings", label: "Manage Settings", icon: Settings },
    ],
  },
];

const ROLE_COLORS: Record<string, string> = {
  owner: "bg-amber-100 text-amber-800 border-amber-200",
  admin: "bg-emerald-100 text-emerald-800 border-emerald-200",
  estimator: "bg-emerald-100 text-emerald-800 border-emerald-200",
  viewer: "bg-gray-100 text-gray-700 border-gray-200",
};

const ROLE_ICONS: Record<string, typeof Crown> = {
  owner: Crown,
  admin: Shield,
  estimator: Package,
  viewer: Eye,
};

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  accepted: "bg-emerald-50 text-emerald-700 border-emerald-200",
  declined: "bg-red-50 text-red-700 border-red-200",
  expired: "bg-gray-50 text-gray-500 border-gray-200",
};

type TabKey = "members" | "roles" | "invitations" | "settings";

export default function Team() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [roles, setRoles] = useState<RoleDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>("members");
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const [showCreateTeam, setShowCreateTeam] = useState(false);
  const [newTeamName, setNewTeamName] = useState("");
  const [newTeamDesc, setNewTeamDesc] = useState("");
  const [creating, setCreating] = useState(false);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("viewer");
  const [inviting, setInviting] = useState(false);

  const [editingMemberId, setEditingMemberId] = useState<number | null>(null);
  const [editingRole, setEditingRole] = useState("");
  const [editingPerms, setEditingPerms] = useState<Record<string, boolean>>({});

  const [teamName, setTeamName] = useState("");
  const [teamDesc, setTeamDesc] = useState("");
  const [teamMaxMembers, setTeamMaxMembers] = useState(5);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchTeams = useCallback(async () => {
    try {
      const res = await fetch(`${BASE}/api/teams`, { credentials: "include" });
      if (res.status === 401) {
        setIsAuthenticated(false);
        setLoading(false);
        return;
      }
      setIsAuthenticated(true);
      const data = await res.json();
      setTeams(data.data || []);
      if (data.data?.length > 0 && !selectedTeam) {
        setSelectedTeam(data.data[0]);
      }
    } catch {
      setError("Failed to load teams");
    } finally {
      setLoading(false);
    }
  }, [selectedTeam]);

  const fetchMembers = useCallback(async (teamId: number) => {
    try {
      const res = await fetch(`${BASE}/api/teams/${teamId}/members`, { credentials: "include" });
      const data = await res.json();
      setMembers(data.data || []);
    } catch {
      setMembers([]);
    }
  }, []);

  const fetchInvitations = useCallback(async (teamId: number) => {
    try {
      const res = await fetch(`${BASE}/api/teams/${teamId}/invitations`, { credentials: "include" });
      const data = await res.json();
      setInvitations(data.data || []);
    } catch {
      setInvitations([]);
    }
  }, []);

  const fetchRoles = useCallback(async () => {
    try {
      const res = await fetch(`${BASE}/api/teams/roles`);
      const data = await res.json();
      setRoles(data.data || []);
    } catch {
      setRoles([]);
    }
  }, []);

  useEffect(() => {
    fetchTeams();
    fetchRoles();
  }, [fetchTeams, fetchRoles]);

  useEffect(() => {
    if (selectedTeam) {
      fetchMembers(selectedTeam.id);
      fetchInvitations(selectedTeam.id);
      setTeamName(selectedTeam.name);
      setTeamDesc(selectedTeam.description || "");
      setTeamMaxMembers(selectedTeam.maxMembers);
    }
  }, [selectedTeam, fetchMembers, fetchInvitations]);

  const showMsg = (msg: string, isError = false) => {
    if (isError) { setError(msg); setSuccess(""); }
    else { setSuccess(msg); setError(""); }
    setTimeout(() => { setError(""); setSuccess(""); }, 4000);
  };

  const handleCreateTeam = async () => {
    if (!newTeamName.trim()) return;
    setCreating(true);
    try {
      const res = await fetch(`${BASE}/api/teams`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: newTeamName.trim(), description: newTeamDesc.trim() }),
      });
      const data = await res.json();
      if (!res.ok) { showMsg(data.error || "Failed to create team", true); return; }
      setSelectedTeam({ ...data.data, userRole: "owner" });
      setShowCreateTeam(false);
      setNewTeamName("");
      setNewTeamDesc("");
      await fetchTeams();
      showMsg("Team created successfully");
    } catch { showMsg("Failed to create team", true); }
    finally { setCreating(false); }
  };

  const handleInvite = async () => {
    if (!inviteEmail.trim() || !selectedTeam) return;
    setInviting(true);
    try {
      const res = await fetch(`${BASE}/api/teams/${selectedTeam.id}/invitations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole }),
      });
      const data = await res.json();
      if (!res.ok) { showMsg(data.error || "Failed to send invitation", true); return; }
      setInviteEmail("");
      await fetchInvitations(selectedTeam.id);
      showMsg("Invitation sent successfully");
    } catch { showMsg("Failed to send invitation", true); }
    finally { setInviting(false); }
  };

  const handleChangeRole = async (memberId: number) => {
    if (!selectedTeam || !editingRole) return;
    try {
      const res = await fetch(`${BASE}/api/teams/${selectedTeam.id}/members/${memberId}/role`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ role: editingRole }),
      });
      const data = await res.json();
      if (!res.ok) { showMsg(data.error || "Failed to update role", true); return; }
      setEditingMemberId(null);
      await fetchMembers(selectedTeam.id);
      showMsg("Role updated");
    } catch { showMsg("Failed to update role", true); }
  };

  const handleUpdatePermissions = async (memberId: number) => {
    if (!selectedTeam) return;
    try {
      const res = await fetch(`${BASE}/api/teams/${selectedTeam.id}/members/${memberId}/permissions`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ permissions: editingPerms }),
      });
      const data = await res.json();
      if (!res.ok) { showMsg(data.error || "Failed to update permissions", true); return; }
      setEditingMemberId(null);
      await fetchMembers(selectedTeam.id);
      showMsg("Permissions updated");
    } catch { showMsg("Failed to update permissions", true); }
  };

  const handleRemoveMember = async (memberId: number) => {
    if (!selectedTeam || !confirm("Are you sure you want to remove this member?")) return;
    try {
      const res = await fetch(`${BASE}/api/teams/${selectedTeam.id}/members/${memberId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) { showMsg(data.error || "Failed to remove member", true); return; }
      await fetchMembers(selectedTeam.id);
      showMsg("Member removed");
    } catch { showMsg("Failed to remove member", true); }
  };

  const handleRevokeInvitation = async (invitationId: number) => {
    if (!selectedTeam) return;
    try {
      const res = await fetch(`${BASE}/api/teams/${selectedTeam.id}/invitations/${invitationId}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) { showMsg("Failed to revoke invitation", true); return; }
      await fetchInvitations(selectedTeam.id);
      showMsg("Invitation revoked");
    } catch { showMsg("Failed to revoke invitation", true); }
  };

  const handleSaveSettings = async () => {
    if (!selectedTeam) return;
    setSaving(true);
    try {
      const res = await fetch(`${BASE}/api/teams/${selectedTeam.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: teamName.trim(), description: teamDesc.trim(), maxMembers: teamMaxMembers }),
      });
      const data = await res.json();
      if (!res.ok) { showMsg(data.error || "Failed to save", true); return; }
      setSelectedTeam({ ...selectedTeam, ...data.data, userRole: selectedTeam.userRole });
      await fetchTeams();
      showMsg("Team settings saved");
    } catch { showMsg("Failed to save", true); }
    finally { setSaving(false); }
  };

  const handleDeleteTeam = async () => {
    if (!selectedTeam || !confirm("Are you sure you want to delete this team? This action cannot be undone.")) return;
    try {
      const res = await fetch(`${BASE}/api/teams/${selectedTeam.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) { showMsg("Failed to delete team", true); return; }
      setSelectedTeam(null);
      await fetchTeams();
      showMsg("Team deleted");
    } catch { showMsg("Failed to delete team", true); }
  };

  const canManageMembers = selectedTeam?.userRole === "owner" || selectedTeam?.userRole === "admin";
  const canManageSettings = selectedTeam?.userRole === "owner";

  const tabs: { key: TabKey; label: string; icon: typeof Users }[] = [
    { key: "members", label: "Members", icon: Users },
    { key: "roles", label: "Roles & Permissions", icon: Shield },
    { key: "invitations", label: "Invitations", icon: Mail },
    { key: "settings", label: "Settings", icon: Settings },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-spin w-8 h-8 border-2 border-secondary border-t-transparent rounded-full" />
        </div>
        <Footer />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <SEOHead title="Team Management" description="Manage your team members and access controls." canonical="/team" />
        <Header />
        <div className="navy-gradient py-16 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(44_54%_54%/0.06),transparent_50%)]" />
          <div className="container mx-auto px-4 relative z-10 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-white text-xs font-mono tracking-widest uppercase mb-6">
              <Users className="w-3.5 h-3.5 text-secondary" />
              Team Management
            </div>
            <h1 className="text-3xl md:text-5xl font-display font-bold text-white mb-4">
              Manage Your <span className="text-gold-gradient italic">Team</span>
            </h1>
            <p className="text-white/50 max-w-lg mx-auto mb-8">
              Add team members, assign roles, and control access to your estimation platform.
            </p>
            <a href="/api/login" className="inline-flex items-center gap-2 gold-gradient text-primary font-bold px-8 py-3 rounded-xl hover:opacity-90 transition-opacity text-sm">
              Log In to Get Started
            </a>
          </div>
          <div className="h-1 w-full gold-gradient absolute bottom-0 left-0" />
        </div>
        <div className="flex-1" />
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SEOHead title="Team Management" description="Manage your team members, roles, and access controls." canonical="/team" />
      <Header />

      <div className="navy-gradient py-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(44_54%_54%/0.06),transparent_50%)]" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-white text-xs font-mono tracking-widest uppercase mb-3">
                <Users className="w-3.5 h-3.5 text-secondary" />
                Team Management
              </div>
              <h1 className="text-2xl md:text-3xl font-display font-bold text-white">
                {selectedTeam ? selectedTeam.name : "Your Teams"}
              </h1>
              {selectedTeam && (
                <p className="text-white/40 text-sm mt-1">
                  {members.length} member{members.length !== 1 ? "s" : ""} · Your role: <span className="text-secondary font-semibold capitalize">{selectedTeam.userRole}</span>
                </p>
              )}
            </div>
            <div className="flex items-center gap-3">
              {teams.length > 1 && (
                <div className="relative">
                  <select
                    value={selectedTeam?.id || ""}
                    onChange={e => {
                      const t = teams.find(t => t.id === parseInt(e.target.value));
                      if (t) setSelectedTeam(t);
                    }}
                    className="appearance-none bg-white/10 border border-white/20 text-white text-sm rounded-lg px-4 py-2 pr-8 focus:outline-none focus:border-secondary cursor-pointer"
                  >
                    {teams.map(t => (
                      <option key={t.id} value={t.id} className="text-primary">{t.name}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 pointer-events-none" />
                </div>
              )}
              <button
                onClick={() => setShowCreateTeam(true)}
                className="inline-flex items-center gap-2 gold-gradient text-primary font-bold px-5 py-2 rounded-xl hover:opacity-90 transition-opacity text-sm"
              >
                <UserPlus className="w-4 h-4" /> New Team
              </button>
            </div>
          </div>
        </div>
        <div className="h-1 w-full gold-gradient absolute bottom-0 left-0" />
      </div>

      <main className="flex-1 container mx-auto px-4 py-8">
        {(error || success) && (
          <div className={`mb-6 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2 ${error ? "bg-red-50 text-red-700 border border-red-200" : "bg-emerald-50 text-emerald-700 border border-emerald-200"}`}>
            {error ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            {error || success}
          </div>
        )}

        {showCreateTeam && (
          <Card className="mb-6 border-secondary/20 overflow-hidden">
            <div className="h-1 w-full gold-gradient" />
            <CardContent className="p-6">
              <h3 className="font-display font-bold text-lg text-primary mb-4">Create New Team</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Team Name</Label>
                  <Input
                    value={newTeamName}
                    onChange={e => setNewTeamName(e.target.value)}
                    placeholder="e.g. Austin Estimating Team"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Description (optional)</Label>
                  <Input
                    value={newTeamDesc}
                    onChange={e => setNewTeamDesc(e.target.value)}
                    placeholder="Brief description of this team"
                    className="mt-1"
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <Button onClick={handleCreateTeam} disabled={creating || !newTeamName.trim()} className="gold-gradient text-primary font-bold">
                  {creating ? "Creating..." : "Create Team"}
                </Button>
                <Button variant="outline" onClick={() => setShowCreateTeam(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {!selectedTeam && teams.length === 0 && !showCreateTeam && (
          <div className="text-center py-20">
            <div className="w-20 h-20 mx-auto rounded-2xl bg-secondary/10 flex items-center justify-center mb-6">
              <Users className="w-10 h-10 text-secondary" />
            </div>
            <h2 className="text-2xl font-display font-bold text-primary mb-3">No Teams Yet</h2>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Create your first team to add members, assign roles, and control who can access your estimation projects.
            </p>
            <button
              onClick={() => setShowCreateTeam(true)}
              className="inline-flex items-center gap-2 gold-gradient text-primary font-bold px-8 py-3 rounded-xl hover:opacity-90 transition-opacity text-sm"
            >
              <UserPlus className="w-4 h-4" /> Create Your First Team
            </button>
          </div>
        )}

        {selectedTeam && (
          <>
            <div className="flex border-b border-border mb-6 overflow-x-auto">
              {tabs.map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === tab.key
                      ? "border-secondary text-secondary"
                      : "border-transparent text-muted-foreground hover:text-primary"
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                  {tab.key === "members" && <span className="text-xs bg-muted px-2 py-0.5 rounded-full ml-1">{members.length}</span>}
                  {tab.key === "invitations" && invitations.filter(i => i.status === "pending").length > 0 && (
                    <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full ml-1">
                      {invitations.filter(i => i.status === "pending").length}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {activeTab === "members" && (
              <div className="space-y-4">
                {canManageMembers && (
                  <Card className="border-border/60">
                    <CardContent className="p-5">
                      <h3 className="font-display font-bold text-primary text-sm mb-3 flex items-center gap-2">
                        <UserPlus className="w-4 h-4 text-secondary" />
                        Invite New Member
                      </h3>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <Input
                          value={inviteEmail}
                          onChange={e => setInviteEmail(e.target.value)}
                          placeholder="Email address"
                          type="email"
                          className="flex-1"
                        />
                        <div className="relative">
                          <select
                            value={inviteRole}
                            onChange={e => setInviteRole(e.target.value)}
                            className="appearance-none border border-border rounded-lg px-4 py-2 pr-8 text-sm bg-background focus:outline-none focus:border-secondary w-full sm:w-40"
                          >
                            <option value="admin">Admin</option>
                            <option value="estimator">Estimator</option>
                            <option value="viewer">Viewer</option>
                          </select>
                          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                        </div>
                        <Button onClick={handleInvite} disabled={inviting || !inviteEmail.includes("@")} className="gold-gradient text-primary font-bold gap-2">
                          <Send className="w-4 h-4" />
                          {inviting ? "Sending..." : "Send Invite"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                <div className="grid gap-3">
                  {members.map(member => {
                    const RoleIcon = ROLE_ICONS[member.role] || Eye;
                    const isEditing = editingMemberId === member.id;

                    return (
                      <Card key={member.id} className={`border-border/60 ${isEditing ? "ring-2 ring-secondary/30" : ""}`}>
                        <CardContent className="p-5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                                {member.firstName?.[0] || member.email?.[0]?.toUpperCase() || "?"}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-primary text-sm">
                                    {[member.firstName, member.lastName].filter(Boolean).join(" ") || "Unnamed User"}
                                  </span>
                                  <span className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md border font-bold flex items-center gap-1 ${ROLE_COLORS[member.role] || ROLE_COLORS.viewer}`}>
                                    <RoleIcon className="w-3 h-3" />
                                    {member.role}
                                  </span>
                                </div>
                                <span className="text-xs text-muted-foreground">{member.email || "No email"}</span>
                              </div>
                            </div>

                            {canManageMembers && member.role !== "owner" && (
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => {
                                    if (isEditing) { setEditingMemberId(null); }
                                    else { setEditingMemberId(member.id); setEditingRole(member.role); setEditingPerms(member.permissions || {}); }
                                  }}
                                  className="p-2 rounded-lg hover:bg-muted transition-colors"
                                  title="Edit role & permissions"
                                >
                                  <UserCog className="w-4 h-4 text-muted-foreground" />
                                </button>
                                <button
                                  onClick={() => handleRemoveMember(member.id)}
                                  className="p-2 rounded-lg hover:bg-red-50 transition-colors"
                                  title="Remove member"
                                >
                                  <Trash2 className="w-4 h-4 text-red-400" />
                                </button>
                              </div>
                            )}
                          </div>

                          {isEditing && (
                            <div className="mt-4 pt-4 border-t border-border/50 space-y-4">
                              <div>
                                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Role</Label>
                                <div className="flex gap-2 flex-wrap">
                                  {["admin", "estimator", "viewer"].map(r => {
                                    const RI = ROLE_ICONS[r] || Eye;
                                    return (
                                      <button
                                        key={r}
                                        onClick={() => setEditingRole(r)}
                                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                                          editingRole === r ? "border-secondary bg-secondary/10 text-secondary" : "border-border hover:border-primary/30"
                                        }`}
                                      >
                                        <RI className="w-3 h-3" />
                                        {r.charAt(0).toUpperCase() + r.slice(1)}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              <div>
                                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Custom Permissions</Label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                  {PERMISSION_GROUPS.flatMap(g => g.permissions).map(p => (
                                    <label key={p.key} className="flex items-center gap-2 text-xs px-3 py-2 rounded-lg border border-border/40 hover:bg-muted/50 cursor-pointer transition-colors">
                                      <input
                                        type="checkbox"
                                        checked={editingPerms[p.key] ?? false}
                                        onChange={e => setEditingPerms({ ...editingPerms, [p.key]: e.target.checked })}
                                        className="rounded border-border"
                                      />
                                      <p.icon className="w-3 h-3 text-muted-foreground" />
                                      <span className="text-primary">{p.label}</span>
                                    </label>
                                  ))}
                                </div>
                              </div>

                              <div className="flex gap-2">
                                <Button size="sm" onClick={() => { handleChangeRole(member.id); handleUpdatePermissions(member.id); }} className="gold-gradient text-primary font-bold text-xs">
                                  Save Changes
                                </Button>
                                <Button size="sm" variant="outline" onClick={() => setEditingMemberId(null)} className="text-xs">
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === "roles" && (
              <div className="space-y-6">
                <p className="text-sm text-muted-foreground">
                  Each role comes with a default set of permissions. Admins and owners can customise individual member permissions.
                </p>
                <div className="grid gap-4">
                  {roles.map(roleDef => {
                    const RoleIcon = ROLE_ICONS[roleDef.role] || Eye;
                    return (
                      <Card key={roleDef.role} className="border-border/60">
                        <CardContent className="p-6">
                          <div className="flex items-start gap-4 mb-4">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                              roleDef.role === "owner" ? "bg-amber-100" :
                              roleDef.role === "admin" ? "bg-emerald-100" :
                              roleDef.role === "estimator" ? "bg-emerald-100" : "bg-gray-100"
                            }`}>
                              <RoleIcon className={`w-5 h-5 ${
                                roleDef.role === "owner" ? "text-amber-700" :
                                roleDef.role === "admin" ? "text-emerald-700" :
                                roleDef.role === "estimator" ? "text-emerald-700" : "text-gray-600"
                              }`} />
                            </div>
                            <div>
                              <h3 className="font-display font-bold text-primary text-base">{roleDef.label}</h3>
                              <p className="text-xs text-muted-foreground">{roleDef.description}</p>
                            </div>
                          </div>

                          <div className="space-y-3">
                            {PERMISSION_GROUPS.map(group => (
                              <div key={group.label}>
                                <div className="flex items-center gap-2 mb-1.5">
                                  <group.icon className="w-3.5 h-3.5 text-secondary" />
                                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{group.label}</span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
                                  {group.permissions.map(p => (
                                    <div key={p.key} className={`flex items-center gap-1.5 text-[11px] px-2 py-1 rounded-md ${
                                      roleDef.permissions[p.key] ? "bg-emerald-50 text-emerald-700" : "bg-gray-50 text-gray-400"
                                    }`}>
                                      {roleDef.permissions[p.key] ? (
                                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                                      ) : (
                                        <XCircle className="w-3 h-3 shrink-0" />
                                      )}
                                      <span className="truncate">{p.label}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === "invitations" && (
              <div className="space-y-4">
                {canManageMembers && (
                  <Card className="border-border/60">
                    <CardContent className="p-5">
                      <h3 className="font-display font-bold text-primary text-sm mb-3 flex items-center gap-2">
                        <Send className="w-4 h-4 text-secondary" />
                        Send Invitation
                      </h3>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <Input
                          value={inviteEmail}
                          onChange={e => setInviteEmail(e.target.value)}
                          placeholder="Email address"
                          type="email"
                          className="flex-1"
                        />
                        <div className="relative">
                          <select
                            value={inviteRole}
                            onChange={e => setInviteRole(e.target.value)}
                            className="appearance-none border border-border rounded-lg px-4 py-2 pr-8 text-sm bg-background focus:outline-none focus:border-secondary w-full sm:w-40"
                          >
                            <option value="admin">Admin</option>
                            <option value="estimator">Estimator</option>
                            <option value="viewer">Viewer</option>
                          </select>
                          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                        </div>
                        <Button onClick={handleInvite} disabled={inviting || !inviteEmail.includes("@")} className="gold-gradient text-primary font-bold gap-2">
                          <Send className="w-4 h-4" />
                          {inviting ? "Sending..." : "Send Invite"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {invitations.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Mail className="w-10 h-10 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">No invitations sent yet</p>
                  </div>
                ) : (
                  <div className="grid gap-3">
                    {invitations.map(inv => (
                      <Card key={inv.id} className="border-border/60">
                        <CardContent className="p-4 flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center">
                              <Mail className="w-4 h-4 text-muted-foreground" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-primary text-sm">{inv.email}</span>
                                <span className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md border font-bold ${ROLE_COLORS[inv.role] || ROLE_COLORS.viewer}`}>
                                  {inv.role}
                                </span>
                                <span className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md border font-bold ${STATUS_STYLES[inv.status] || STATUS_STYLES.pending}`}>
                                  {inv.status}
                                </span>
                              </div>
                              <span className="text-[11px] text-muted-foreground">
                                Invited by {[inv.inviterFirstName, inv.inviterLastName].filter(Boolean).join(" ") || "Unknown"} · Expires {new Date(inv.expiresAt).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                          {inv.status === "pending" && canManageMembers && (
                            <button
                              onClick={() => handleRevokeInvitation(inv.id)}
                              className="p-2 rounded-lg hover:bg-red-50 transition-colors"
                              title="Revoke invitation"
                            >
                              <XCircle className="w-4 h-4 text-red-400" />
                            </button>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "settings" && (
              <div className="max-w-2xl space-y-6">
                {canManageSettings ? (
                  <>
                    <Card className="border-border/60">
                      <CardContent className="p-6 space-y-4">
                        <h3 className="font-display font-bold text-primary text-base flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-secondary" />
                          Team Details
                        </h3>
                        <div>
                          <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Team Name</Label>
                          <Input value={teamName} onChange={e => setTeamName(e.target.value)} className="mt-1" />
                        </div>
                        <div>
                          <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Description</Label>
                          <Input value={teamDesc} onChange={e => setTeamDesc(e.target.value)} placeholder="Team description" className="mt-1" />
                        </div>
                        <div>
                          <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Maximum Members</Label>
                          <Input
                            type="number"
                            min={1}
                            max={100}
                            value={teamMaxMembers}
                            onChange={e => setTeamMaxMembers(parseInt(e.target.value) || 5)}
                            className="mt-1 w-32"
                          />
                        </div>
                        <Button onClick={handleSaveSettings} disabled={saving} className="gold-gradient text-primary font-bold">
                          {saving ? "Saving..." : "Save Changes"}
                        </Button>
                      </CardContent>
                    </Card>

                    <Card className="border-red-200">
                      <CardContent className="p-6">
                        <h3 className="font-display font-bold text-red-700 text-base mb-2 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4" />
                          Danger Zone
                        </h3>
                        <p className="text-sm text-muted-foreground mb-4">
                          Permanently delete this team and remove all members. This action cannot be undone.
                        </p>
                        <Button variant="outline" className="border-red-200 text-red-600 hover:bg-red-50" onClick={handleDeleteTeam}>
                          Delete Team
                        </Button>
                      </CardContent>
                    </Card>
                  </>
                ) : (
                  <Card className="border-border/60">
                    <CardContent className="p-6 text-center">
                      <Shield className="w-10 h-10 mx-auto text-muted-foreground/30 mb-3" />
                      <p className="text-sm text-muted-foreground">Only the team owner can modify team settings.</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
