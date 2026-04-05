import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button, Card, CardContent } from "@/components/ui";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, Download, Loader2, FileText, Calendar, Clock, DollarSign,
  Ruler, ClipboardList, MessageSquareWarning, BarChart3, Calculator, ShieldAlert,
  Send, CheckCircle, Mail, User, Building2, ArrowRight,
} from "lucide-react";
import { Link } from "wouter";

type DeliverableType = "takeoff" | "scope" | "rfi" | "project-report" | "estimation" | "risk-analysis";

interface ProjectData {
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
  scopeData: any;
  estimateParams: any;
  projectInfoData: any;
}

export default function ProjectDetail({ projectId }: { projectId: string }) {
  const { isLoading: authLoading, isAuthenticated, login } = useAuth();
  const { toast } = useToast();
  const [project, setProject] = useState<ProjectData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [generatingDeliverable, setGeneratingDeliverable] = useState<Record<string, boolean>>({});

  const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch(`${baseUrl}/api/projects/${projectId}`, { credentials: "include" })
      .then(r => {
        if (!r.ok) throw new Error(r.status === 404 ? "Project not found" : "Failed to load project");
        return r.json();
      })
      .then(data => setProject(data.data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, projectId, baseUrl]);

  const handleDownloadDeliverable = useCallback(async (type: DeliverableType) => {
    if (!project?.scopeData || !project?.projectInfoData) return;
    setGeneratingDeliverable(prev => ({ ...prev, [type]: true }));
    try {
      const res = await fetch(`${baseUrl}/api/generate-deliverable`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          scope: project.scopeData,
          projectInfo: project.projectInfoData,
          params: project.estimateParams || { detailMult: 1.35, awiMult: 1.0, schedMult: 1.0 },
        }),
      });
      const data = await res.json();
      if (data.ok && data.downloadUrl) {
        window.open(`${baseUrl}${data.downloadUrl}`, "_blank");
      } else {
        toast({ title: "Download failed", description: data.error || "Could not generate the report.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Network error", description: "Failed to connect to server.", variant: "destructive" });
    } finally {
      setGeneratingDeliverable(prev => ({ ...prev, [type]: false }));
    }
  }, [project, baseUrl, toast]);

  if (authLoading || (isAuthenticated && loading)) {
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
          <p className="text-muted-foreground">Log in to view your project details.</p>
          <Button onClick={login} size="lg" variant="secondary" className="font-semibold">Log In</Button>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen bg-cream">
        <Header />
        <div className="container mx-auto px-4 py-16 text-center space-y-6">
          <FileText className="w-16 h-16 mx-auto text-primary/30" />
          <h1 className="text-3xl font-display font-bold text-primary">{error || "Project not found"}</h1>
          <Link href="/account">
            <Button variant="outline"><ArrowLeft className="w-4 h-4 mr-2" /> Back to Account</Button>
          </Link>
        </div>
      </div>
    );
  }

  const hasScopeData = !!project.scopeData;

  const deliverables = [
    { type: "takeoff" as DeliverableType, icon: <Ruler className="w-6 h-6" />, label: "Online Takeoff", desc: "Item-by-item millwork takeoff with quantities, dimensions & drawing references", color: "text-emerald-600 bg-emerald-50", accentBar: "bg-emerald-400/40 group-hover:bg-emerald-400" },
    { type: "scope" as DeliverableType, icon: <ClipboardList className="w-6 h-6" />, label: "Scope of Work", desc: "Categorized scope overview with project summary & room breakdown", color: "text-emerald-600 bg-emerald-50", accentBar: "bg-emerald-400/40 group-hover:bg-emerald-400" },
    { type: "rfi" as DeliverableType, icon: <MessageSquareWarning className="w-6 h-6" />, label: "RFI Log", desc: "Requests for information with priority levels & drawing references", color: "text-violet-600 bg-violet-50", accentBar: "bg-violet-400/40 group-hover:bg-violet-400" },
    { type: "project-report" as DeliverableType, icon: <BarChart3 className="w-6 h-6" />, label: "Project Report", desc: "Executive summary, complexity analysis & recommendations", color: "text-amber-600 bg-amber-50", accentBar: "bg-amber-400/40 group-hover:bg-amber-400" },
    { type: "estimation" as DeliverableType, icon: <Calculator className="w-6 h-6" />, label: "Cost Estimation", desc: "Detailed hours breakdown, multipliers & ballpark pricing", color: "text-rose-600 bg-rose-50", accentBar: "bg-rose-400/40 group-hover:bg-rose-400" },
    { type: "risk-analysis" as DeliverableType, icon: <ShieldAlert className="w-6 h-6" />, label: "Risk Analysis", desc: "Risk severity ratings, categories & mitigation strategies", color: "text-emerald-600 bg-emerald-50", accentBar: "bg-emerald-400/40 group-hover:bg-emerald-400" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-10 max-w-6xl space-y-8">
        <div className="flex items-center gap-3">
          <Link href="/account">
            <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground hover:text-primary">
              <ArrowLeft className="w-4 h-4" /> All Projects
            </Button>
          </Link>
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-display font-bold text-primary">{project.projectName}</h1>
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            {project.clientCompany && (
              <span className="flex items-center gap-1.5"><Building2 className="w-4 h-4" /> {project.clientCompany}</span>
            )}
            {project.clientEmail && (
              <span className="flex items-center gap-1.5"><Mail className="w-4 h-4" /> {project.clientEmail}</span>
            )}
            <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" /> {new Date(project.createdAt).toLocaleDateString()}</span>
            {project.refNum && (
              <span className="font-mono text-xs bg-primary/5 px-2 py-0.5 rounded">Ref: {project.refNum}</span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-display font-bold text-primary">{project.totalItems ?? 0}</div>
              <div className="text-xs text-muted-foreground mt-1 flex items-center justify-center gap-1"><FileText className="w-3 h-3" /> Items</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-display font-bold text-primary">{project.totalBaseHours ?? 0}</div>
              <div className="text-xs text-muted-foreground mt-1 flex items-center justify-center gap-1"><Clock className="w-3 h-3" /> Base Hours</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-display font-bold text-secondary">${(project.priceLow ?? 0).toLocaleString()}</div>
              <div className="text-xs text-muted-foreground mt-1 flex items-center justify-center gap-1"><DollarSign className="w-3 h-3" /> Low Estimate</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-display font-bold text-secondary">${(project.priceHigh ?? 0).toLocaleString()}</div>
              <div className="text-xs text-muted-foreground mt-1 flex items-center justify-center gap-1"><DollarSign className="w-3 h-3" /> High Estimate</div>
            </CardContent>
          </Card>
        </div>

        {hasScopeData ? (
          <>
            <div className="flex items-center gap-4">
              <div className="flex-1 h-px bg-border" />
              <span className="text-xs font-mono text-gold-dim tracking-wider uppercase font-medium px-3">Download Project Deliverables</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {deliverables.map((d) => (
                <Card key={d.type} className="card-hover border-border/60 overflow-hidden group">
                  <div className={`h-1 w-full ${d.accentBar} transition-colors`} />
                  <CardContent className="p-6 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-xl ${d.color} flex items-center justify-center shrink-0`}>
                        {d.icon}
                      </div>
                      <h3 className="font-display font-bold text-primary">{d.label}</h3>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{d.desc}</p>
                    <Button
                      variant="outline"
                      className="w-full"
                      disabled={generatingDeliverable[d.type]}
                      onClick={() => handleDownloadDeliverable(d.type)}
                    >
                      {generatingDeliverable[d.type] ? (
                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating...</>
                      ) : (
                        <><Download className="w-4 h-4 mr-2" /> Download PDF</>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        ) : (
          <Card className="border-dashed border-2 border-border/60">
            <CardContent className="p-10 text-center space-y-4">
              <FileText className="w-12 h-12 mx-auto text-muted-foreground/30" />
              <div>
                <h3 className="font-display font-bold text-lg text-primary">Analysis Data Not Available</h3>
                <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
                  This project was created before we started saving full analysis data. Run a new analysis to access all deliverables.
                </p>
              </div>
              <Link href="/">
                <Button variant="secondary" className="gap-2">
                  Start New Analysis <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}

        {project.emailSent && (
          <div className="flex items-center gap-3 p-4 rounded-lg bg-green-50 border border-green-200 text-green-700">
            <CheckCircle className="w-5 h-5 shrink-0" />
            <div>
              <div className="font-semibold text-sm">Email Package Sent</div>
              <div className="text-xs text-green-600/70">
                Full package was delivered to {project.clientEmail}
                {project.refNum && ` · Ref: ${project.refNum}`}
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
