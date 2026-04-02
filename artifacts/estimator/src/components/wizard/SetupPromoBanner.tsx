import { useState, useEffect } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { Link } from "wouter";
import { Card, CardContent, Button } from "@/components/ui";
import {
  Building2, ArrowRight, CheckCircle, Sparkles, Settings,
  DollarSign, Briefcase, Shield, X, AlertTriangle,
} from "lucide-react";

type SetupStatus = "loading" | "not-logged-in" | "incomplete" | "complete";

interface SetupPromoBannerProps {
  variant?: "hero" | "wizard" | "compact";
  className?: string;
}

export function SetupPromoBanner({ variant = "wizard", className = "" }: SetupPromoBannerProps) {
  const { isAuthenticated, login } = useAuth();
  const [status, setStatus] = useState<SetupStatus>("loading");
  const [dismissed, setDismissed] = useState(false);
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");

  useEffect(() => {
    if (!isAuthenticated) {
      setStatus("not-logged-in");
      return;
    }

    fetch(`${baseUrl}/api/company-profile`, { credentials: "include" })
      .then((r) => {
        if (!r.ok) {
          setStatus("incomplete");
          return null;
        }
        return r.json();
      })
      .then((data) => {
        if (!data) return;
        if (data.data?.setupComplete) {
          setStatus("complete");
        } else {
          setCompletedSteps((data.data?.completedSteps as string[]) || []);
          setStatus("incomplete");
        }
      })
      .catch(() => setStatus("incomplete"));
  }, [baseUrl, isAuthenticated]);

  if (dismissed || status === "loading" || status === "complete") return null;

  const totalSteps = 6;
  const doneCount = completedSteps.length;
  const progressPct = Math.round((doneCount / totalSteps) * 100);

  if (variant === "compact") {
    if (status === "not-logged-in") return null;

    return (
      <div className={`relative bg-gradient-to-r from-secondary/8 via-secondary/5 to-transparent border border-secondary/20 rounded-lg p-3.5 flex items-center gap-3 ${className}`}>
        <div className="w-8 h-8 rounded-lg bg-secondary/15 flex items-center justify-center shrink-0">
          <Settings className="w-4 h-4 text-secondary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-primary">
            Complete your account setup for precise quotes
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {doneCount > 0
              ? `${doneCount} of ${totalSteps} steps done — your rates, markup & specialties shape every estimate.`
              : "Add your labor rates, markup percentages, and specialties so AI uses your actual numbers."}
          </p>
        </div>
        <Link href="/setup">
          <Button variant="secondary" size="sm" className="gap-1 text-xs shrink-0">
            Setup <ArrowRight className="w-3 h-3" />
          </Button>
        </Link>
        <button aria-label="Dismiss setup banner" onClick={() => setDismissed(true)} className="absolute top-1.5 right-1.5 p-1 rounded-md text-muted-foreground/40 hover:text-muted-foreground transition-colors">
          <X className="w-3 h-3" />
        </button>
      </div>
    );
  }

  if (variant === "hero") {
    return (
      <div className={`${className}`}>
        {status === "not-logged-in" ? (
          <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-white/[0.06] border border-white/10 backdrop-blur-sm max-w-xl mx-auto">
            <Shield className="w-5 h-5 text-secondary shrink-0" />
            <p className="text-xs text-white/60 text-left flex-1">
              <strong className="text-white/80">Set up your account first</strong> for estimates built on your actual labor rates, markup, and specialties — not generic defaults.
            </p>
            <Button onClick={login} variant="secondary" size="sm" className="gap-1 text-xs shrink-0">
              Log In <ArrowRight className="w-3 h-3" />
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-white/[0.06] border border-secondary/20 backdrop-blur-sm max-w-xl mx-auto">
            <AlertTriangle className="w-5 h-5 text-secondary shrink-0" />
            <p className="text-xs text-white/60 text-left flex-1">
              <strong className="text-white/80">Complete your setup</strong> ({doneCount}/{totalSteps} steps) for AI-generated quotes that use your real rates — not industry averages.
            </p>
            <Link href="/setup">
              <Button variant="secondary" size="sm" className="gap-1 text-xs shrink-0">
                Finish Setup <ArrowRight className="w-3 h-3" />
              </Button>
            </Link>
          </div>
        )}
      </div>
    );
  }

  return (
    <Card className={`relative border-2 border-secondary/25 bg-gradient-to-r from-secondary/[0.04] via-transparent to-secondary/[0.02] overflow-hidden ${className}`}>
      <div className="absolute top-0 left-0 right-0 h-1 bg-muted-foreground/10">
        <div className="h-full gold-gradient transition-all duration-500" style={{ width: `${progressPct}%` }} />
      </div>
      <button aria-label="Dismiss setup banner" onClick={() => setDismissed(true)} className="absolute top-3 right-3 p-1.5 rounded-md text-muted-foreground/40 hover:text-muted-foreground transition-colors z-10">
        <X className="w-3.5 h-3.5" />
      </button>

      <CardContent className="p-6 pt-5">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center shrink-0 mt-0.5">
            <Building2 className="w-6 h-6 text-secondary" />
          </div>

          <div className="flex-1 space-y-3">
            <div>
              <h3 className="font-display font-bold text-primary text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-secondary" />
                Set Up Your Account for Precise Estimates
              </h3>
              <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                {status === "not-logged-in"
                  ? "Sign in and set up your company profile so every AI-generated estimate reflects your actual labor rates, material costs, and markup — not generic industry averages."
                  : "Complete your company profile so every quote is tailored to your shop. The AI uses your actual rates, specialties, and pricing structure for bid-ready accuracy."}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { icon: DollarSign, label: "Your Labor Rates", done: completedSteps.includes("pricing") },
                { icon: Briefcase, label: "Your Specialties", done: completedSteps.includes("specialties") },
                { icon: Building2, label: "Company Details", done: completedSteps.includes("company") },
                { icon: Settings, label: "Your Software", done: completedSteps.includes("software") },
              ].map((item, i) => {
                const Icon = item.icon;
                return (
                  <div key={i} className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs ${item.done ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-muted/30 border-border text-muted-foreground"}`}>
                    {item.done
                      ? <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      : <Icon className="w-3.5 h-3.5 shrink-0" />}
                    <span className="truncate">{item.label}</span>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-3 pt-1">
              {status === "not-logged-in" ? (
                <Button onClick={login} variant="secondary" size="sm" className="gap-1.5 font-semibold">
                  Log In & Set Up <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              ) : (
                <Link href="/setup">
                  <Button variant="secondary" size="sm" className="gap-1.5 font-semibold">
                    {doneCount > 0 ? "Continue Setup" : "Start Setup"} <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              )}
              <span className="text-[11px] text-muted-foreground">
                {doneCount > 0 ? `${doneCount} of ${totalSteps} steps complete` : "Takes about 5 minutes"}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
