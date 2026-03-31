import { useState, useEffect } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { Header } from "@/components/layout/Header";
import { Button, Card, CardContent } from "@/components/ui";
import { User, Mail, Calendar, FileText, CreditCard, ExternalLink, Loader2, Clock, DollarSign } from "lucide-react";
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
}

export default function Account() {
  const { user, isLoading, isAuthenticated, login } = useAuth();
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      setLoadingProjects(true);
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");
      fetch(`${baseUrl}/api/projects`, { credentials: "include" })
        .then(r => r.json())
        .then(data => setProjects(data.data || []))
        .catch(() => {})
        .finally(() => setLoadingProjects(false));

      const params = new URLSearchParams(window.location.search);
      if (params.get("checkout") === "success") {
        fetch(`${baseUrl}/api/sync-subscription`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        }).catch(() => {});
        window.history.replaceState({}, "", window.location.pathname);
      }
    }
  }, [isAuthenticated]);

  const handleManageBilling = async () => {
    setPortalLoading(true);
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");
      const res = await fetch(`${baseUrl}/api/customer-portal`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
    } finally {
      setPortalLoading(false);
    }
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
          <h1 className="text-3xl font-display font-bold text-primary">Sign In Required</h1>
          <p className="text-muted-foreground max-w-md mx-auto">Log in to view your account, project history, and manage your subscription.</p>
          <Button onClick={login} size="lg" variant="secondary" className="font-semibold">
            Log In
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream">
      <Header />
      <div className="container mx-auto px-4 py-10 max-w-5xl space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold text-primary">My Account</h1>
            <p className="text-muted-foreground mt-1">Manage your profile, subscription, and project history</p>
          </div>
          <Link href="/pricing">
            <Button variant="outline" size="sm" className="gap-2">
              <CreditCard className="w-4 h-4" /> View Plans
            </Button>
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <Card className="md:col-span-1">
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
              <div className="border-t pt-4 space-y-3">
                <Button
                  onClick={handleManageBilling}
                  disabled={portalLoading}
                  variant="outline"
                  className="w-full gap-2"
                >
                  {portalLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ExternalLink className="w-4 h-4" />}
                  Manage Billing
                </Button>
              </div>
            </CardContent>
          </Card>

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
                    <div key={p.id} className="border rounded-lg p-4 hover:border-secondary/40 transition-colors">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-semibold text-primary">{p.projectName}</div>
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
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
