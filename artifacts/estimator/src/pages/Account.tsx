import { useState, useEffect } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button, Card, CardContent } from "@/components/ui";
import {
  User, Mail, Calendar, FileText, Loader2, Clock, DollarSign,
  ArrowRight, Database, Building2, Settings, CheckCircle, AlertCircle, Sparkles,
  SlidersHorizontal, Calculator, Workflow, Upload, Palette, Ruler, Paintbrush,
  Shield,
} from "lucide-react";
import { Link } from "wouter";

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

export default function Account() {
  const { user, isLoading, isAuthenticated, login } = useAuth();
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [projectsError, setProjectsError] = useState(false);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [profile, setProfile] = useState<CompanyProfileSummary | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");
      setLoadingProjects(true);
      fetch(`${baseUrl}/api/projects`, { credentials: "include" })
        .then(r => r.json())
        .then(data => setProjects(data.data || []))
        .catch(() => setProjectsError(true))
        .finally(() => setLoadingProjects(false));

      setLoadingProfile(true);
      fetch(`${baseUrl}/api/company-profile`, { credentials: "include" })
        .then(r => r.json())
        .then(res => {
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
    }
  }, [isAuthenticated]);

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
          <h1 className="text-3xl font-display font-bold text-primary">Sign In Required</h1>
          <p className="text-muted-foreground max-w-md mx-auto">Log in to view your account and project history.</p>
          <Button onClick={login} size="lg" variant="secondary" className="font-semibold">
            Log In
          </Button>
        </div>
      </div>
    );
  }

  const profileComplete = profile?.setupComplete || false;
  const profileSteps = profile?.completedSteps?.length || 0;

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-10 max-w-5xl space-y-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-primary">My Account</h1>
          <p className="text-muted-foreground mt-1">Manage your profile, company data, and project history</p>
        </div>

        {!loadingProfile && !profileComplete && (
          <Card className="border-l-4 border-l-secondary bg-gradient-to-r from-secondary/5 to-transparent overflow-hidden">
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
                  {profileSteps > 0 ? "Complete Your Company Setup" : "Set Up Your Company Profile"}
                </div>
                <div className="text-sm text-muted-foreground mt-0.5">
                  {profileSteps > 0
                    ? `${profileSteps}/6 steps completed. Finish setup to unlock personalized estimates.`
                    : "Configure your rates, specialties, and past projects for AI-calibrated estimates."}
                </div>
              </div>
              <Link href="/setup">
                <Button variant="secondary" size="sm" className="gap-1.5 font-semibold shrink-0">
                  {profileSteps > 0 ? "Continue" : "Get Started"} <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}

        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-1 space-y-4">
            <Card>
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                  {user?.profileImageUrl ? (
                    <img src={user.profileImageUrl} alt="" className="w-14 h-14 rounded-full" />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                      <User className="w-7 h-7 text-primary" />
                    </div>
                  )}
                  <div>
                    <div className="font-display font-bold text-primary text-lg">
                      {user?.firstName} {user?.lastName}
                    </div>
                    <div className="text-sm text-muted-foreground flex items-center gap-1">
                      <Mail className="w-3 h-3" /> {user?.email}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 space-y-3">
                <h3 className="font-display font-bold text-sm text-primary flex items-center gap-2">
                  <Shield className="w-4 h-4 text-secondary" /> Verification
                </h3>
                <p className="text-xs text-muted-foreground">
                  Verify your email and phone number for account security and trusted bidding.
                </p>
                <Link href="/verify">
                  <Button variant="ghost" size="sm" className="w-full gap-1.5 text-xs">
                    <Shield className="w-3 h-3" /> Verify Identity
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-sm text-primary flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-secondary" /> Company Profile
                  </h3>
                  {profileComplete && <CheckCircle className="w-4 h-4 text-emerald-500" />}
                </div>

                {loadingProfile ? (
                  <div className="flex justify-center py-4">
                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  </div>
                ) : profile ? (
                  <div className="space-y-2">
                    {profile.companyName && (
                      <div className="text-sm font-medium text-primary">{profile.companyName}</div>
                    )}
                    {profile.experienceLevel && (
                      <div className="text-xs text-muted-foreground capitalize">
                        Level: {profile.experienceLevel}
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
                        <div
                          className="h-full bg-secondary rounded-full transition-all"
                          style={{ width: `${(profileSteps / 6) * 100}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-muted-foreground">{profileSteps}/6</span>
                    </div>
                    <Link href="/setup">
                      <Button variant="ghost" size="sm" className="w-full gap-1.5 text-xs mt-1">
                        <Settings className="w-3 h-3" /> {profileComplete ? "Edit Profile" : "Continue Setup"}
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="text-center py-2">
                    <Link href="/setup">
                      <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                        <Sparkles className="w-3 h-3" /> Set Up Profile
                      </Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 space-y-3">
                <h3 className="font-display font-bold text-sm text-primary flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-secondary" /> Custom Parameters
                </h3>
                <p className="text-xs text-muted-foreground">
                  Request parameters specific to your business that aren't in the standard setup.
                </p>
                <Link href="/custom-parameters">
                  <Button variant="ghost" size="sm" className="w-full gap-1.5 text-xs">
                    <SlidersHorizontal className="w-3 h-3" /> Manage Parameters
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 space-y-3">
                <h3 className="font-display font-bold text-sm text-primary flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-secondary" /> Pricing Scenarios
                </h3>
                <p className="text-xs text-muted-foreground">
                  Create formula-based pricing structures for different bid types — standard, rush, budget, and more.
                </p>
                <Link href="/scenarios">
                  <Button variant="ghost" size="sm" className="w-full gap-1.5 text-xs">
                    <Calculator className="w-3 h-3" /> Manage Scenarios
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 space-y-3">
                <h3 className="font-display font-bold text-sm text-primary flex items-center gap-2">
                  <Workflow className="w-4 h-4 text-secondary" /> Estimation Flows
                </h3>
                <p className="text-xs text-muted-foreground">
                  Define reusable estimation workflows — choose which AI steps to run and in what order.
                </p>
                <Link href="/flows">
                  <Button variant="ghost" size="sm" className="w-full gap-1.5 text-xs">
                    <Workflow className="w-3 h-3" /> Manage Flows
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 space-y-3">
                <h3 className="font-display font-bold text-sm text-primary flex items-center gap-2">
                  <Database className="w-4 h-4 text-secondary" /> Pricing Database
                </h3>
                <p className="text-xs text-muted-foreground">
                  Upload your own pricing data (CSV) or enter rates manually. Used when "My Pricing DB" is selected in your flow.
                </p>
                <Link href="/pricing-db">
                  <Button variant="ghost" size="sm" className="w-full gap-1.5 text-xs">
                    <Upload className="w-3 h-3" /> Manage Pricing Data
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 space-y-3">
                <h3 className="font-display font-bold text-sm text-primary flex items-center gap-2">
                  <Palette className="w-4 h-4 text-secondary" /> Bid Templates
                </h3>
                <p className="text-xs text-muted-foreground">
                  Upload existing bid templates or create from themes with editable sections — cover page, pricing table, scope, terms, and more.
                </p>
                <Link href="/bid-templates">
                  <Button variant="ghost" size="sm" className="w-full gap-1.5 text-xs">
                    <Palette className="w-3 h-3" /> Manage Templates
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 space-y-3">
                <h3 className="font-display font-bold text-sm text-primary flex items-center gap-2">
                  <Ruler className="w-4 h-4 text-secondary" /> Service Templates
                </h3>
                <p className="text-xs text-muted-foreground">
                  Customize report templates per service type — takeoff, scope, RFI, project report, bid, and risk analysis.
                </p>
                <Link href="/service-templates">
                  <Button variant="ghost" size="sm" className="w-full gap-1.5 text-xs">
                    <Ruler className="w-3 h-3" /> Manage Service Templates
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 space-y-3">
                <h3 className="font-display font-bold text-sm text-primary flex items-center gap-2">
                  <Paintbrush className="w-4 h-4 text-secondary" /> Company Branding
                </h3>
                <p className="text-xs text-muted-foreground">
                  Upload your logo, set brand colors and fonts — applied across all your reports and bids.
                </p>
                <Link href="/branding">
                  <Button variant="ghost" size="sm" className="w-full gap-1.5 text-xs">
                    <Paintbrush className="w-3 h-3" /> Manage Branding
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>

          <Card className="md:col-span-2">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-display font-bold text-primary">Project History</h2>
                <div className="text-xs text-muted-foreground font-mono">
                  {projects.length} project{projects.length !== 1 ? "s" : ""}
                </div>
              </div>

              {loadingProjects ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                </div>
              ) : projectsError ? (
                <div className="text-center py-12 space-y-3">
                  <FileText className="w-10 h-10 mx-auto text-red-300" />
                  <p className="text-muted-foreground">Could not load your projects. Please try again later.</p>
                </div>
              ) : projects.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <FileText className="w-10 h-10 mx-auto text-muted-foreground/30" />
                  <p className="text-muted-foreground">No projects yet</p>
                  <Link href="/">
                    <Button variant="secondary" size="sm">Start Your First Estimate</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {projects.map(p => (
                    <Link key={p.id} href={`/project/${p.id}`} className="block">
                      <div className="border rounded-lg p-4 hover:border-secondary/40 hover:shadow-sm transition-all cursor-pointer group">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="font-semibold text-primary group-hover:text-secondary transition-colors flex items-center gap-2">
                              {p.projectName}
                              <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-secondary" />
                            </div>
                            <div className="text-xs text-muted-foreground mt-0.5">
                              {p.clientCompany && `${p.clientCompany} · `}
                              {p.refNum || "No ref"}
                            </div>
                          </div>
                          <div className="text-right">
                            {p.priceLow != null && p.priceHigh != null ? (
                              <div className="text-sm font-mono font-semibold text-primary flex items-center gap-1">
                                <DollarSign className="w-3 h-3" />
                                {p.priceLow.toLocaleString()} – ${p.priceHigh.toLocaleString()}
                              </div>
                            ) : null}
                            <div className="text-[10px] text-muted-foreground mt-0.5 flex items-center gap-1 justify-end">
                              <Calendar className="w-3 h-3" />
                              {new Date(p.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                          {p.totalItems != null && (
                            <span className="flex items-center gap-1"><FileText className="w-3 h-3" /> {p.totalItems} items</span>
                          )}
                          {p.totalBaseHours != null && (
                            <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {p.totalBaseHours} hrs</span>
                          )}
                          {p.emailSent && (
                            <span className="flex items-center gap-1 text-green-600"><Mail className="w-3 h-3" /> Emailed</span>
                          )}
                          {p.hasScopeData && (
                            <span className="flex items-center gap-1 text-secondary"><Database className="w-3 h-3" /> All deliverables</span>
                          )}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
