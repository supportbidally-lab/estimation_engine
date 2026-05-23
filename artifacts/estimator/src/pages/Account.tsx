import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button, Card, CardContent } from "@/components/ui";
import { DropboxConnectCard } from "@/components/dropbox/DropboxConnectCard";
import {
  User, Mail, Calendar, FileText, Loader2, Clock, DollarSign,
  ArrowRight, Database, Building2, Settings, CheckCircle, AlertCircle, Sparkles,
  SlidersHorizontal, Calculator, Workflow, Upload, Palette, Ruler, Paintbrush,
  Shield, CreditCard, BarChart3, History, LogOut, Trash2, Crown,
  TrendingUp, Zap, ExternalLink, RefreshCw, ChevronRight, Award,
  Lock, Eye, Monitor,
} from "lucide-react";
import { Link, useSearch } from "wouter";

type TabId = "overview" | "billing" | "usage" | "security" | "settings";

interface AccountDashboard {
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    profileImageUrl: string | null;
    emailVerified: boolean;
    phoneNumber: string | null;
    phoneVerified: boolean;
    createdAt: string;
  };
  tier: {
    slug: string;
    name: string;
    features: string[];
    perBidPrice: number | null;
    monthlyPrice: number | null;
    estimatedTurnaround: string;
  };
  credits: {
    remaining: number;
    freeBidsRemaining: number;
    subscription: {
      type: string;
      billingCycle: string;
      periodEnd: string | null;
      carryOver: boolean;
    } | null;
  };
  stats: {
    totalProjects: number;
    projectsThisMonth: number;
    totalCreditsUsed: number;
  };
  recentTransactions: Transaction[];
  hasStripeCustomer: boolean;
  hasSubscription: boolean;
}

interface Transaction {
  id: number;
  type: string;
  amount: number;
  tier: string;
  balanceAfter: number | null;
  description: string | null;
  stripePaymentId?: string | null;
  jobId?: string | null;
  createdAt: string;
}

interface UsageData {
  chartData: Array<{
    label: string;
    bids: number;
    creditsUsed: number;
    projects: number;
  }>;
}

interface SessionInfo {
  handle: string;
  isCurrent: boolean;
  expiresAt: string;
}

interface ProjectRecord {
  id: number;
  projectName: string;
  clientEmail: string | null;
  clientCompany: string | null;
  totalItems: number | null;
  totalBaseHours: number | null;
  priceLow: number | null;
  priceHigh: number | null;
  emailSent: boolean;
  refNum: string | null;
  status: string | null;
  createdAt: string;
  hasScopeData?: boolean;
}

interface CompanyProfileSummary {
  setupComplete: boolean;
  companyName: string | null;
  experienceLevel: string | null;
  completedSteps: string[];
}

const TIER_COLORS: Record<string, string> = {
  community: "bg-slate-100 text-slate-700 border-slate-200",
  fast_track: "bg-amber-50 text-amber-700 border-amber-200",
  elite: "bg-violet-50 text-violet-700 border-violet-200",
};

const TIER_ICONS: Record<string, typeof Zap> = {
  community: User,
  fast_track: Zap,
  elite: Crown,
};

export default function Account() {
  const { user, isLoading, isAuthenticated, login, logout } = useAuth();
  const searchString = useSearch();
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [dashboard, setDashboard] = useState<AccountDashboard | null>(null);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [profile, setProfile] = useState<CompanyProfileSummary | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadingTransactions, setLoadingTransactions] = useState(false);
  const [txPage, setTxPage] = useState(1);
  const [txTotalPages, setTxTotalPages] = useState(1);
  const [usageData, setUsageData] = useState<UsageData | null>(null);
  const [loadingUsage, setLoadingUsage] = useState(false);
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [revokingSession, setRevokingSession] = useState<string | null>(null);
  const [portalLoading, setPortalLoading] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [editFirstName, setEditFirstName] = useState("");
  const [editLastName, setEditLastName] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");

  const loadDashboard = useCallback(() => {
    setLoadingDashboard(true);
    fetch(`${baseUrl}/api/account/dashboard`, { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        if (data.user) setDashboard(data);
      })
      .catch(() => {})
      .finally(() => setLoadingDashboard(false));
  }, [baseUrl]);

  const loadTransactions = useCallback(
    (page: number) => {
      setLoadingTransactions(true);
      fetch(`${baseUrl}/api/account/transactions?page=${page}&limit=10`, {
        credentials: "include",
      })
        .then((r) => r.json())
        .then((data) => {
          setTransactions(data.data || []);
          setTxTotalPages(data.pagination?.totalPages || 1);
        })
        .catch(() => {})
        .finally(() => setLoadingTransactions(false));
    },
    [baseUrl],
  );

  const loadUsage = useCallback(() => {
    setLoadingUsage(true);
    fetch(`${baseUrl}/api/account/usage-stats`, { credentials: "include" })
      .then((r) => r.json())
      .then((data) => setUsageData(data))
      .catch(() => {})
      .finally(() => setLoadingUsage(false));
  }, [baseUrl]);

  const loadSessions = useCallback(() => {
    setLoadingSessions(true);
    fetch(`${baseUrl}/api/account/active-sessions`, { credentials: "include" })
      .then((r) => r.json())
      .then((data) => setSessions(data.sessions || []))
      .catch(() => {})
      .finally(() => setLoadingSessions(false));
  }, [baseUrl]);

  useEffect(() => {
    if (!isAuthenticated) return;
    loadDashboard();

    setLoadingProjects(true);
    fetch(`${baseUrl}/api/projects`, { credentials: "include" })
      .then((r) => r.json())
      .then((data) => setProjects(data.data || []))
      .catch(() => {})
      .finally(() => setLoadingProjects(false));

    setLoadingProfile(true);
    fetch(`${baseUrl}/api/company-profile`, { credentials: "include" })
      .then((r) => r.json())
      .then((res) => {
        if (res.data) {
          setProfile({
            setupComplete: res.data.setupComplete || false,
            companyName: res.data.companyName,
            experienceLevel: res.data.experienceLevel,
            completedSteps: (res.data.completedSteps as string[]) || [],
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoadingProfile(false));
  }, [isAuthenticated, baseUrl, loadDashboard]);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (activeTab === "billing") loadTransactions(txPage);
    if (activeTab === "usage") loadUsage();
    if (activeTab === "security") loadSessions();
  }, [activeTab, isAuthenticated, txPage, loadTransactions, loadUsage, loadSessions]);

  useEffect(() => {
    if (searchString.includes("checkout=success")) {
      setActiveTab("billing");
    }
  }, [searchString]);

  const openStripePortal = async () => {
    setPortalLoading(true);
    try {
      const res = await fetch(`${baseUrl}/api/stripe/customer-portal`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.url) window.open(data.url, "_blank");
      }
    } catch {}
    setPortalLoading(false);
  };

  const revokeSession = async (handle: string) => {
    setRevokingSession(handle);
    try {
      const res = await fetch(`${baseUrl}/api/account/sessions/${handle}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        setSessions((prev) => prev.filter((s) => s.handle !== handle));
      }
    } catch {}
    setRevokingSession(null);
  };

  const saveProfileEdit = async () => {
    setSavingProfile(true);
    try {
      const res = await fetch(`${baseUrl}/api/account/profile`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: editFirstName,
          lastName: editLastName,
        }),
      });
      if (res.ok) {
        setEditingProfile(false);
        loadDashboard();
      }
    } catch {}
    setSavingProfile(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-cream">
        <Header />
        <div className="flex items-center justify-center py-32">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-cream">
        <Header />
        <div className="container mx-auto px-4 py-16 text-center space-y-6">
          <User className="w-16 h-16 mx-auto text-primary/30" />
          <h1 className="text-3xl font-display font-bold text-primary">
            Sign In Required
          </h1>
          <p className="text-muted-foreground max-w-md mx-auto">
            Log in to view your account and project history.
          </p>
          <Button
            onClick={login}
            size="lg"
            variant="secondary"
            className="font-semibold"
          >
            Log In
          </Button>
        </div>
      </div>
    );
  }

  const profileComplete = profile?.setupComplete || false;
  const profileSteps = profile?.completedSteps?.length || 0;
  const tierSlug = dashboard?.tier?.slug || "community";
  const TierIcon = TIER_ICONS[tierSlug] || User;

  const tabs: { id: TabId; label: string; icon: typeof User }[] = [
    { id: "overview", label: "Overview", icon: BarChart3 },
    { id: "billing", label: "Billing & Plans", icon: CreditCard },
    { id: "usage", label: "Usage", icon: TrendingUp },
    { id: "security", label: "Security", icon: Shield },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8 max-w-6xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-display font-bold text-primary">
              My Account
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage your profile, billing, security, and preferences
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 ${TIER_COLORS[tierSlug]}`}
            >
              <TierIcon className="w-3.5 h-3.5" />
              {dashboard?.tier?.name || "Community Queue"}
            </div>
            {dashboard?.credits && (
              <div className="text-xs text-muted-foreground font-mono">
                {tierSlug === "community"
                  ? `${dashboard.credits.freeBidsRemaining} free bids left`
                  : `${dashboard.credits.remaining} credits`}
              </div>
            )}
          </div>
        </div>

        {!loadingProfile && !profileComplete && (
          <Card className="border-l-4 border-l-secondary bg-gradient-to-r from-secondary/5 to-transparent overflow-hidden mb-6">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center shrink-0">
                {profileSteps > 0 ? (
                  <AlertCircle className="w-6 h-6 text-secondary" />
                ) : (
                  <Sparkles className="w-6 h-6 text-secondary" />
                )}
              </div>
              <div className="flex-1">
                <div className="font-display font-bold text-primary">
                  {profileSteps > 0
                    ? "Complete Your Company Setup"
                    : "Set Up Your Company Profile"}
                </div>
                <div className="text-sm text-muted-foreground mt-0.5">
                  {profileSteps > 0
                    ? `${profileSteps}/6 steps completed. Finish setup to unlock personalized estimates.`
                    : "Configure your rates, specialties, and past projects for AI-calibrated estimates."}
                </div>
              </div>
              <Link href="/setup">
                <Button
                  variant="secondary"
                  size="sm"
                  className="gap-1.5 font-semibold shrink-0"
                >
                  {profileSteps > 0 ? "Continue" : "Get Started"}{" "}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}

        <div className="flex gap-1 border-b border-border mb-6 overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? "border-secondary text-secondary"
                    : "border-transparent text-muted-foreground hover:text-primary hover:border-border"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === "overview" && (
          <OverviewTab
            dashboard={dashboard}
            loadingDashboard={loadingDashboard}
            projects={projects}
            loadingProjects={loadingProjects}
            tierSlug={tierSlug}
          />
        )}

        {activeTab === "billing" && (
          <BillingTab
            dashboard={dashboard}
            transactions={transactions}
            loadingTransactions={loadingTransactions}
            txPage={txPage}
            txTotalPages={txTotalPages}
            setTxPage={setTxPage}
            openStripePortal={openStripePortal}
            portalLoading={portalLoading}
            tierSlug={tierSlug}
          />
        )}

        {activeTab === "usage" && (
          <UsageTab
            usageData={usageData}
            loadingUsage={loadingUsage}
            dashboard={dashboard}
          />
        )}

        {activeTab === "security" && (
          <SecurityTab
            dashboard={dashboard}
            sessions={sessions}
            loadingSessions={loadingSessions}
            revokeSession={revokeSession}
            revokingSession={revokingSession}
          />
        )}

        {activeTab === "settings" && (
          <SettingsTab
            dashboard={dashboard}
            profile={profile}
            profileComplete={profileComplete}
            profileSteps={profileSteps}
            editingProfile={editingProfile}
            setEditingProfile={setEditingProfile}
            editFirstName={editFirstName}
            setEditFirstName={setEditFirstName}
            editLastName={editLastName}
            setEditLastName={setEditLastName}
            savingProfile={savingProfile}
            saveProfileEdit={saveProfileEdit}
            logout={logout}
          />
        )}
      </main>
      <Footer />
    </div>
  );
}

function OverviewTab({
  dashboard,
  loadingDashboard,
  projects,
  loadingProjects,
  tierSlug,
}: {
  dashboard: AccountDashboard | null;
  loadingDashboard: boolean;
  projects: ProjectRecord[];
  loadingProjects: boolean;
  tierSlug: string;
}) {
  if (loadingDashboard) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  const stats = [
    {
      label: "Current Plan",
      value: dashboard?.tier?.name || "Community Queue",
      icon: Crown,
      color: "text-violet-600",
      bg: "bg-violet-50",
    },
    {
      label: tierSlug === "community" ? "Free Bids Left" : "Credits Left",
      value:
        tierSlug === "community"
          ? `${dashboard?.credits?.freeBidsRemaining ?? 0} / 3`
          : `${dashboard?.credits?.remaining ?? 0}`,
      icon: CreditCard,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      label: "Total Projects",
      value: `${dashboard?.stats?.totalProjects ?? 0}`,
      icon: FileText,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      label: "This Month",
      value: `${dashboard?.stats?.projectsThisMonth ?? 0}`,
      icon: TrendingUp,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-lg ${stat.bg} flex items-center justify-center`}
                  >
                    <Icon className={`w-5 h-5 ${stat.color}`} />
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">
                      {stat.label}
                    </div>
                    <div className="text-lg font-bold text-primary font-mono">
                      {stat.value}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-primary">
                Recent Activity
              </h3>
              <History className="w-4 h-4 text-muted-foreground" />
            </div>
            {!dashboard?.recentTransactions?.length ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                No recent activity
              </p>
            ) : (
              <div className="space-y-3">
                {dashboard.recentTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between py-2 border-b border-border/50 last:border-0"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center ${tx.type === "purchase" ? "bg-emerald-50" : "bg-amber-50"}`}
                      >
                        {tx.type === "purchase" ? (
                          <DollarSign className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <FileText className="w-4 h-4 text-amber-600" />
                        )}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-primary">
                          {tx.description || tx.type}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(tx.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <div
                      className={`text-sm font-mono font-semibold ${tx.amount > 0 ? "text-emerald-600" : "text-amber-600"}`}
                    >
                      {tx.amount > 0 ? "+" : ""}
                      {tx.amount}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-primary">
                Recent Projects
              </h3>
              <Link href="/">
                <Button variant="ghost" size="sm" className="text-xs gap-1">
                  New Estimate <ArrowRight className="w-3 h-3" />
                </Button>
              </Link>
            </div>

            {loadingProjects ? (
              <div className="flex justify-center py-6">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              </div>
            ) : projects.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                No projects yet
              </p>
            ) : (
              <div className="space-y-2">
                {projects.slice(0, 5).map((p) => (
                  <Link key={p.id} href={`/project/${p.id}`}>
                    <div className="flex items-center justify-between p-3 rounded-lg hover:bg-primary/5 transition-colors cursor-pointer group">
                      <div>
                        <div className="text-sm font-medium text-primary group-hover:text-secondary transition-colors">
                          {p.projectName}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {p.clientCompany || p.refNum || "—"} ·{" "}
                          {new Date(p.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      {p.priceLow != null && p.priceHigh != null && (
                        <div className="text-xs font-mono text-primary">
                          ${p.priceLow.toLocaleString()} –{" "}
                          ${p.priceHigh.toLocaleString()}
                        </div>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {dashboard?.credits?.subscription && (
        <Card className="border-l-4 border-l-secondary">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Award className="w-5 h-5 text-secondary" />
              <div>
                <div className="font-display font-bold text-sm text-primary">
                  Active Subscription
                </div>
                <div className="text-xs text-muted-foreground">
                  {dashboard.credits.subscription.billingCycle} plan
                  {dashboard.credits.subscription.periodEnd &&
                    ` · Renews ${new Date(dashboard.credits.subscription.periodEnd).toLocaleDateString()}`}
                </div>
              </div>
            </div>
            <Link href="/pricing">
              <Button
                variant="ghost"
                size="sm"
                className="text-xs gap-1"
              >
                Manage <ChevronRight className="w-3 h-3" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function BillingTab({
  dashboard,
  transactions,
  loadingTransactions,
  txPage,
  txTotalPages,
  setTxPage,
  openStripePortal,
  portalLoading,
  tierSlug,
}: {
  dashboard: AccountDashboard | null;
  transactions: Transaction[];
  loadingTransactions: boolean;
  txPage: number;
  txTotalPages: number;
  setTxPage: (p: number) => void;
  openStripePortal: () => void;
  portalLoading: boolean;
  tierSlug: string;
}) {
  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-3 gap-4">
        <Card className="md:col-span-2">
          <CardContent className="p-6">
            <h3 className="font-display font-bold text-primary mb-4 flex items-center gap-2">
              <Crown className="w-5 h-5 text-secondary" />
              Current Plan
            </h3>
            <div className="flex items-start justify-between">
              <div>
                <div className="text-2xl font-bold text-primary">
                  {dashboard?.tier?.name || "Community Queue"}
                </div>
                <div className="text-sm text-muted-foreground mt-1">
                  {dashboard?.tier?.estimatedTurnaround &&
                    `Turnaround: ${dashboard.tier.estimatedTurnaround}`}
                </div>
                {dashboard?.credits?.subscription && (
                  <div className="mt-3 space-y-1">
                    <div className="text-sm text-muted-foreground">
                      <span className="font-medium text-primary">
                        Billing:{" "}
                      </span>
                      {dashboard.credits.subscription.billingCycle}
                    </div>
                    {dashboard.credits.subscription.periodEnd && (
                      <div className="text-sm text-muted-foreground">
                        <span className="font-medium text-primary">
                          Renews:{" "}
                        </span>
                        {new Date(
                          dashboard.credits.subscription.periodEnd,
                        ).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                )}
                <div className="flex gap-2 mt-4">
                  <Link href="/pricing">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="gap-1.5 font-semibold"
                    >
                      {tierSlug === "community"
                        ? "Upgrade Plan"
                        : "Change Plan"}{" "}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </Link>
                  {dashboard?.hasStripeCustomer && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      onClick={openStripePortal}
                      disabled={portalLoading}
                    >
                      {portalLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ExternalLink className="w-3.5 h-3.5" />
                      )}
                      Billing Portal
                    </Button>
                  )}
                </div>
              </div>
              <div className="text-right">
                {dashboard?.tier?.monthlyPrice ? (
                  <div>
                    <div className="text-3xl font-bold text-primary font-mono">
                      ${dashboard.tier.monthlyPrice}
                    </div>
                    <div className="text-xs text-muted-foreground">/month</div>
                  </div>
                ) : dashboard?.tier?.perBidPrice ? (
                  <div>
                    <div className="text-3xl font-bold text-primary font-mono">
                      ${dashboard.tier.perBidPrice}
                    </div>
                    <div className="text-xs text-muted-foreground">/bid</div>
                  </div>
                ) : (
                  <div className="text-2xl font-bold text-emerald-600">
                    Free
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <h3 className="font-display font-bold text-primary mb-4 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-secondary" />
              Credits
            </h3>
            <div className="space-y-4">
              {tierSlug === "community" ? (
                <div>
                  <div className="text-4xl font-bold text-primary font-mono">
                    {dashboard?.credits?.freeBidsRemaining ?? 0}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    free bids remaining this week
                  </div>
                  <div className="mt-3 h-2 bg-border rounded-full overflow-hidden">
                    <div
                      className="h-full bg-secondary rounded-full transition-all"
                      style={{
                        width: `${((dashboard?.credits?.freeBidsRemaining ?? 0) / 3) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <div className="text-4xl font-bold text-primary font-mono">
                    {dashboard?.credits?.remaining ?? 0}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    credits remaining
                  </div>
                </div>
              )}
              <div className="text-xs text-muted-foreground pt-2 border-t border-border">
                Total credits used:{" "}
                <span className="font-mono font-semibold text-primary">
                  {dashboard?.stats?.totalCreditsUsed ?? 0}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-primary flex items-center gap-2">
              <History className="w-5 h-5 text-secondary" />
              Transaction History
            </h3>
          </div>

          {loadingTransactions ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
            </div>
          ) : transactions.length === 0 ? (
            <div className="text-center py-8">
              <History className="w-10 h-10 mx-auto text-muted-foreground/30 mb-2" />
              <p className="text-sm text-muted-foreground">
                No transactions yet
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 px-3 text-xs text-muted-foreground font-medium">
                        Date
                      </th>
                      <th className="text-left py-2 px-3 text-xs text-muted-foreground font-medium">
                        Type
                      </th>
                      <th className="text-left py-2 px-3 text-xs text-muted-foreground font-medium">
                        Description
                      </th>
                      <th className="text-right py-2 px-3 text-xs text-muted-foreground font-medium">
                        Amount
                      </th>
                      <th className="text-right py-2 px-3 text-xs text-muted-foreground font-medium">
                        Balance
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx) => (
                      <tr
                        key={tx.id}
                        className="border-b border-border/50 hover:bg-primary/5"
                      >
                        <td className="py-2.5 px-3 text-muted-foreground">
                          {new Date(tx.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                              tx.type === "purchase"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {tx.type}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-primary">
                          {tx.description || "—"}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono font-semibold ${tx.amount > 0 ? "text-emerald-600" : "text-amber-600"}`}
                        >
                          {tx.amount > 0 ? "+" : ""}
                          {tx.amount}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-muted-foreground">
                          {tx.balanceAfter ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {txTotalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={txPage <= 1}
                    onClick={() => setTxPage(txPage - 1)}
                  >
                    Previous
                  </Button>
                  <span className="text-xs text-muted-foreground">
                    Page {txPage} of {txTotalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={txPage >= txTotalPages}
                    onClick={() => setTxPage(txPage + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-emerald-400">
        <CardContent className="p-5">
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-emerald-500" />
            <div>
              <div className="font-display font-bold text-sm text-primary">
                Secure Payment Processing
              </div>
              <div className="text-xs text-muted-foreground">
                All payments are securely processed through Stripe. We never
                store your card details. Your payment information is encrypted
                with bank-level 256-bit SSL security.
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function UsageTab({
  usageData,
  loadingUsage,
  dashboard,
}: {
  usageData: UsageData | null;
  loadingUsage: boolean;
  dashboard: AccountDashboard | null;
}) {
  if (loadingUsage) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  const chartData = usageData?.chartData || [];
  const maxBids = Math.max(1, ...chartData.map((d) => d.bids));

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5 text-center">
            <BarChart3 className="w-8 h-8 mx-auto text-emerald-500 mb-2" />
            <div className="text-3xl font-bold text-primary font-mono">
              {dashboard?.stats?.totalProjects ?? 0}
            </div>
            <div className="text-xs text-muted-foreground">Total Bids</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 text-center">
            <TrendingUp className="w-8 h-8 mx-auto text-emerald-500 mb-2" />
            <div className="text-3xl font-bold text-primary font-mono">
              {dashboard?.stats?.projectsThisMonth ?? 0}
            </div>
            <div className="text-xs text-muted-foreground">This Month</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 text-center">
            <DollarSign className="w-8 h-8 mx-auto text-amber-500 mb-2" />
            <div className="text-3xl font-bold text-primary font-mono">
              {dashboard?.stats?.totalCreditsUsed ?? 0}
            </div>
            <div className="text-xs text-muted-foreground">
              Credits Used (All Time)
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-6">
          <h3 className="font-display font-bold text-primary mb-6 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-secondary" />
            6-Month Activity
          </h3>

          {chartData.length === 0 ? (
            <div className="text-center py-8">
              <BarChart3 className="w-10 h-10 mx-auto text-muted-foreground/30 mb-2" />
              <p className="text-sm text-muted-foreground">
                No activity data yet
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-end gap-2 h-40">
                {chartData.map((d, i) => (
                  <div
                    key={i}
                    className="flex-1 flex flex-col items-center gap-1"
                  >
                    <div className="text-xs font-mono text-primary font-semibold">
                      {d.bids || ""}
                    </div>
                    <div className="w-full flex flex-col items-center">
                      <div
                        className="w-full max-w-[40px] bg-secondary/80 rounded-t-md transition-all"
                        style={{
                          height: `${Math.max(4, (d.bids / maxBids) * 120)}px`,
                        }}
                      />
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-1">
                      {d.label}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border">
                {chartData
                  .filter((d) => d.bids > 0 || d.projects > 0)
                  .slice(-3)
                  .map((d, i) => (
                    <div key={i} className="text-center">
                      <div className="text-xs text-muted-foreground">
                        {d.label}
                      </div>
                      <div className="text-sm font-mono font-semibold text-primary">
                        {d.bids} bids
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {d.creditsUsed} credits
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function SecurityTab({
  dashboard,
  sessions,
  loadingSessions,
  revokeSession,
  revokingSession,
}: {
  dashboard: AccountDashboard | null;
  sessions: SessionInfo[];
  loadingSessions: boolean;
  revokeSession: (sid: string) => void;
  revokingSession: string | null;
}) {
  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="p-6">
          <h3 className="font-display font-bold text-primary mb-4 flex items-center gap-2">
            <Shield className="w-5 h-5 text-secondary" />
            Verification Status
          </h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-muted-foreground" />
                <div>
                  <div className="text-sm font-medium text-primary">Email</div>
                  <div className="text-xs text-muted-foreground">
                    {dashboard?.user?.email || "—"}
                  </div>
                </div>
              </div>
              {dashboard?.user?.emailVerified ? (
                <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium">
                  <CheckCircle className="w-4 h-4" /> Verified
                </span>
              ) : (
                <Link href="/verify">
                  <Button variant="outline" size="sm" className="text-xs gap-1">
                    <Shield className="w-3 h-3" /> Verify
                  </Button>
                </Link>
              )}
            </div>
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center gap-3">
                <Lock className="w-5 h-5 text-muted-foreground" />
                <div>
                  <div className="text-sm font-medium text-primary">Phone</div>
                  <div className="text-xs text-muted-foreground">
                    {dashboard?.user?.phoneNumber || "Not set"}
                  </div>
                </div>
              </div>
              {dashboard?.user?.phoneVerified ? (
                <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium">
                  <CheckCircle className="w-4 h-4" /> Verified
                </span>
              ) : (
                <Link href="/verify">
                  <Button variant="outline" size="sm" className="text-xs gap-1">
                    <Shield className="w-3 h-3" /> Verify
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-primary flex items-center gap-2">
              <Monitor className="w-5 h-5 text-secondary" />
              Active Sessions
            </h3>
            <div className="text-xs text-muted-foreground font-mono">
              {sessions.length} active
            </div>
          </div>

          {loadingSessions ? (
            <div className="flex justify-center py-6">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
            </div>
          ) : sessions.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              No active sessions found
            </p>
          ) : (
            <div className="space-y-3">
              {sessions.map((session) => (
                <div
                  key={session.handle}
                  className={`flex items-center justify-between p-4 border rounded-lg ${session.isCurrent ? "border-secondary/50 bg-secondary/5" : ""}`}
                >
                  <div className="flex items-center gap-3">
                    <Monitor className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <div className="text-sm font-medium text-primary flex items-center gap-2">
                        Session
                        {session.isCurrent && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-secondary/20 text-secondary font-semibold">
                            Current
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Expires:{" "}
                        {new Date(session.expiresAt).toLocaleDateString()}{" "}
                        {new Date(session.expiresAt).toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                  {!session.isCurrent && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs text-red-500 hover:text-red-700 hover:bg-red-50 gap-1"
                      onClick={() => revokeSession(session.handle)}
                      disabled={revokingSession === session.handle}
                    >
                      {revokingSession === session.handle ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Trash2 className="w-3 h-3" />
                      )}
                      Revoke
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-emerald-400">
        <CardContent className="p-5">
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-emerald-500" />
            <div>
              <div className="font-display font-bold text-sm text-primary">
                Account Security
              </div>
              <div className="text-xs text-muted-foreground">
                Your account is secured via Replit OAuth. Verify your email and
                phone number for additional security. Revoke any sessions you
                don't recognize.
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SettingsTab({
  dashboard,
  profile,
  profileComplete,
  profileSteps,
  editingProfile,
  setEditingProfile,
  editFirstName,
  setEditFirstName,
  editLastName,
  setEditLastName,
  savingProfile,
  saveProfileEdit,
  logout,
}: {
  dashboard: AccountDashboard | null;
  profile: CompanyProfileSummary | null;
  profileComplete: boolean;
  profileSteps: number;
  editingProfile: boolean;
  setEditingProfile: (v: boolean) => void;
  editFirstName: string;
  setEditFirstName: (v: string) => void;
  editLastName: string;
  setEditLastName: (v: string) => void;
  savingProfile: boolean;
  saveProfileEdit: () => void;
  logout: () => void;
}) {
  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardContent className="p-6">
            <h3 className="font-display font-bold text-primary mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-secondary" />
              Profile Information
            </h3>
            {editingProfile ? (
              <div className="space-y-4">
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">
                    First Name
                  </label>
                  <input
                    type="text"
                    value={editFirstName}
                    onChange={(e) => setEditFirstName(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg text-sm text-primary bg-white focus:outline-none focus:ring-2 focus:ring-secondary/30"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={editLastName}
                    onChange={(e) => setEditLastName(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg text-sm text-primary bg-white focus:outline-none focus:ring-2 focus:ring-secondary/30"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={saveProfileEdit}
                    disabled={savingProfile}
                    className="gap-1.5"
                  >
                    {savingProfile && (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    )}
                    Save
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditingProfile(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  {dashboard?.user?.profileImageUrl ? (
                    <img
                      src={dashboard.user.profileImageUrl}
                      alt=""
                      className="w-14 h-14 rounded-full"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                      <User className="w-7 h-7 text-primary" />
                    </div>
                  )}
                  <div>
                    <div className="font-display font-bold text-primary text-lg">
                      {dashboard?.user?.firstName} {dashboard?.user?.lastName}
                    </div>
                    <div className="text-sm text-muted-foreground flex items-center gap-1">
                      <Mail className="w-3 h-3" /> {dashboard?.user?.email}
                    </div>
                  </div>
                </div>
                <div className="text-xs text-muted-foreground">
                  Member since:{" "}
                  {dashboard?.user?.createdAt
                    ? new Date(dashboard.user.createdAt).toLocaleDateString()
                    : "—"}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 text-xs"
                  onClick={() => {
                    setEditFirstName(dashboard?.user?.firstName || "");
                    setEditLastName(dashboard?.user?.lastName || "");
                    setEditingProfile(true);
                  }}
                >
                  <Settings className="w-3 h-3" /> Edit Profile
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-primary flex items-center gap-2">
                <Building2 className="w-5 h-5 text-secondary" />
                Company Profile
              </h3>
              {profileComplete && (
                <CheckCircle className="w-4 h-4 text-emerald-500" />
              )}
            </div>
            {profile ? (
              <div className="space-y-3">
                {profile.companyName && (
                  <div className="text-sm font-medium text-primary">
                    {profile.companyName}
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
                    <div
                      className="h-full bg-secondary rounded-full transition-all"
                      style={{ width: `${(profileSteps / 6) * 100}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono text-muted-foreground">
                    {profileSteps}/6
                  </span>
                </div>
                <Link href={profileComplete ? "/setup?edit=1" : "/setup"}>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full gap-1.5 text-xs"
                  >
                    <Settings className="w-3 h-3" />{" "}
                    {profileComplete ? "Edit Profile" : "Continue Setup"}
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="text-center py-2">
                <Link href="/setup">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 text-xs"
                  >
                    <Sparkles className="w-3 h-3" /> Set Up Profile
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        <DropboxConnectCard />
      </div>

      <Card>
        <CardContent className="p-6">
          <h3 className="font-display font-bold text-primary mb-4 flex items-center gap-2">
            <Settings className="w-5 h-5 text-secondary" />
            Tools & Configuration
          </h3>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
            {[
              {
                href: "/custom-parameters",
                icon: SlidersHorizontal,
                label: "Custom Parameters",
              },
              {
                href: "/scenarios",
                icon: Calculator,
                label: "Pricing Scenarios",
              },
              { href: "/flows", icon: Workflow, label: "Estimation Flows" },
              { href: "/pricing-db", icon: Database, label: "Pricing Database" },
              { href: "/bid-templates", icon: Palette, label: "Bid Templates" },
              {
                href: "/service-templates",
                icon: Ruler,
                label: "Service Templates",
              },
              { href: "/branding", icon: Paintbrush, label: "Company Branding" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href}>
                  <div className="flex items-center gap-3 p-3 border rounded-lg hover:border-secondary/40 hover:bg-secondary/5 transition-all cursor-pointer group">
                    <Icon className="w-4 h-4 text-secondary" />
                    <span className="text-sm font-medium text-primary group-hover:text-secondary transition-colors">
                      {item.label}
                    </span>
                    <ChevronRight className="w-3 h-3 text-muted-foreground ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card className="border border-red-200">
        <CardContent className="p-6">
          <h3 className="font-display font-bold text-red-600 mb-3 flex items-center gap-2">
            <LogOut className="w-5 h-5" />
            Sign Out
          </h3>
          <p className="text-sm text-muted-foreground mb-4">
            Sign out of your account on this device. Your data will be saved.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="text-red-600 border-red-200 hover:bg-red-50 gap-1.5"
            onClick={logout}
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
