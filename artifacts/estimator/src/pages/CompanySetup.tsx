import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button, Card, CardContent } from "@/components/ui";
import { useToast } from "@/hooks/use-toast";
import { SetupProgress } from "@/components/setup/SetupProgress";
import { StepCompany } from "@/components/setup/StepCompany";
import { StepSpecialties } from "@/components/setup/StepSpecialties";
import { StepOperations } from "@/components/setup/StepOperations";
import { StepSoftware } from "@/components/setup/StepSoftware";
import { StepPricing } from "@/components/setup/StepPricing";
import { StepHistory } from "@/components/setup/StepHistory";
import {
  Loader2, User, Building2, Layers, Settings, Monitor, DollarSign,
  FolderOpen, CheckCircle, ArrowRight, Sparkles,
} from "lucide-react";
import { useLocation, useSearch } from "wouter";

const STEP_KEYS = ["company", "specialties", "operations", "software", "pricing", "history"] as const;

const STEPS = [
  { key: "company", label: "Company", icon: <Building2 className="w-4 h-4" /> },
  { key: "specialties", label: "Specialties", icon: <Layers className="w-4 h-4" /> },
  { key: "operations", label: "Operations", icon: <Settings className="w-4 h-4" /> },
  { key: "software", label: "Software", icon: <Monitor className="w-4 h-4" /> },
  { key: "pricing", label: "Pricing", icon: <DollarSign className="w-4 h-4" /> },
  { key: "history", label: "History", icon: <FolderOpen className="w-4 h-4" /> },
];

const STEP_FIELDS: Record<string, string[]> = {
  company: [
    "companyName", "companyWebsite", "yearsInBusiness", "employeeCount",
    "annualRevenue", "companyAddress", "companyCity", "companyState",
    "companyZip", "contactPhone", "contactEmail",
  ],
  specialties: [
    "millworkSpecialties", "primaryFocus", "projectTypes",
    "typicalProjectSize", "annualProjectVolume",
  ],
  operations: [
    "installationMethod", "submittalsMethod", "cncCapability",
    "deliveryMethod", "finishingCapability", "warehouseSpace", "unionShop",
  ],
  software: [
    "estimatingSoftware", "cadSoftware", "projectMgmtSoftware",
    "accountingSoftware", "otherSoftware",
  ],
  pricing: [
    "laborRateLow", "laborRateHigh", "markupPercent",
    "overheadPercent", "profitPercent",
  ],
  history: ["pastProjects", "pastProjectFiles"],
};

function computeExperienceLevel(data: Record<string, any>): string {
  const years = data.yearsInBusiness || 0;
  const employees = data.employeeCount || "";
  const revenue = data.annualRevenue || "";

  const empNum = parseInt(employees) || 0;
  const isHighRevenue = ["$5M - $10M", "$10M - $25M", "$25M+"].includes(revenue);

  if (years >= 10 || empNum >= 30 || isHighRevenue) return "established";
  if (years >= 5 || empNum >= 15) return "growing";
  if (years >= 1) return "emerging";
  return "newbie";
}

export default function CompanySetup() {
  const { isLoading: authLoading, isAuthenticated, login } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const search = useSearch();
  const editMode = new URLSearchParams(search).get("edit") === "1";

  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [setupDone, setSetupDone] = useState(false);

  const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    fetch(`${baseUrl}/api/company-profile`, { credentials: "include" })
      .then(r => r.json())
      .then(res => {
        if (res.data) {
          const profile = res.data;
          const restored: Record<string, any> = {};
          Object.values(STEP_FIELDS).flat().forEach(field => {
            if (profile[field] !== null && profile[field] !== undefined) {
              restored[field] = profile[field];
            }
          });
          setFormData(restored);
          setCompletedSteps((profile.completedSteps as string[]) || []);
          if (profile.setupComplete && !editMode) {
            setSetupDone(true);
          } else if (!editMode) {
            const completed = (profile.completedSteps as string[]) || [];
            const firstIncomplete = STEP_KEYS.findIndex(k => !completed.includes(k));
            if (firstIncomplete >= 0) setCurrentStep(firstIncomplete);
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, baseUrl]);

  const saveStep = useCallback(async (stepKey: string, extraData?: Record<string, any>) => {
    setSaving(true);
    try {
      const mergedData = { ...formData, ...(extraData || {}) };
      const stepData: Record<string, any> = {};
      const fields = STEP_FIELDS[stepKey];
      if (fields) {
        fields.forEach(f => {
          if (mergedData[f] !== undefined) stepData[f] = mergedData[f];
        });
      }

      if (stepKey === "company") {
        stepData.experienceLevel = computeExperienceLevel(mergedData);
      }

      const res = await fetch(`${baseUrl}/api/company-profile`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ step: stepKey, data: stepData }),
      });
      const result = await res.json();

      if (result.data) {
        setCompletedSteps((result.data.completedSteps as string[]) || []);
        if (result.setupComplete && !editMode) {
          setSetupDone(true);
        }
        return true;
      }
      return false;
    } catch {
      toast({ title: "Save failed", description: "Could not save your progress. Please try again.", variant: "destructive" });
      return false;
    } finally {
      setSaving(false);
    }
  }, [formData, baseUrl, toast]);

  const goNext = useCallback(async () => {
    const stepKey = STEP_KEYS[currentStep];
    const saved = await saveStep(stepKey);
    if (saved && currentStep < STEP_KEYS.length - 1) {
      setCurrentStep(prev => prev + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [currentStep, saveStep]);

  const goBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const finishSetup = async () => {
    const saved = await saveStep("history");
    if (saved) {
      toast({
        title: "Company Profile Complete!",
        description: "Your estimating experience is now personalized to your business.",
        className: "bg-green-50 text-green-900 border-green-200",
      });
    }
  };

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
          <Building2 className="w-16 h-16 mx-auto text-primary/30" />
          <h1 className="text-3xl font-display font-bold text-primary">Set Up Your Company Profile</h1>
          <p className="text-muted-foreground max-w-md mx-auto">
            Sign in to configure Bidally AI with your company's data for personalized estimates.
          </p>
          <Button onClick={login} size="lg" variant="secondary" className="font-semibold">
            Log In to Get Started
          </Button>
        </div>
      </div>
    );
  }

  if (setupDone) {
    return (
      <div className="min-h-screen flex flex-col bg-cream">
        <Header />
        <main className="flex-1 container mx-auto px-4 py-16 max-w-2xl">
          <Card className="overflow-hidden">
            <div className="h-2 bg-gradient-to-r from-secondary via-secondary/80 to-emerald-500" />
            <CardContent className="p-10 text-center space-y-6">
              <div className="w-20 h-20 mx-auto rounded-full bg-emerald-100 flex items-center justify-center">
                <CheckCircle className="w-10 h-10 text-emerald-600" />
              </div>
              <div>
                <h1 className="text-3xl font-display font-bold text-primary">
                  {formData.companyName ? `${formData.companyName} is Set Up!` : "Profile Complete!"}
                </h1>
                <p className="text-muted-foreground mt-2 max-w-md mx-auto">
                  Your company profile is configured. Bidally AI will now use your actual rates,
                  specialties, and business data for every estimate.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-4 max-w-sm mx-auto">
                <div className="text-center">
                  <div className="text-2xl font-bold text-secondary">{completedSteps.length}/6</div>
                  <div className="text-[10px] text-muted-foreground">Sections</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-secondary capitalize">
                    {formData.experienceLevel || computeExperienceLevel(formData)}
                  </div>
                  <div className="text-[10px] text-muted-foreground">Level</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-secondary">
                    {(formData.pastProjects || []).length}
                  </div>
                  <div className="text-[10px] text-muted-foreground">Past Projects</div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                <Button onClick={() => navigate("/")} variant="secondary" className="gap-2 font-semibold">
                  <Sparkles className="w-4 h-4" /> Start Estimating
                </Button>
                <Button onClick={() => { setSetupDone(false); setCurrentStep(0); }} variant="outline" className="gap-2">
                  <Settings className="w-4 h-4" /> Edit Profile
                </Button>
                <Button onClick={() => navigate("/account")} variant="ghost" className="gap-2">
                  My Account <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-10 max-w-3xl space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-display font-bold text-primary">Company Profile Setup</h1>
          <p className="text-muted-foreground max-w-lg mx-auto">
            Configure your company data so Bidally AI generates estimates tailored to your business.
            Your progress is saved at each step.
          </p>
        </div>

        <SetupProgress steps={STEPS} currentStep={currentStep} completedSteps={completedSteps} />

        <Card className="shadow-lg border-border/60">
          <CardContent className="p-6 md:p-8">
            {currentStep === 0 && (
              <StepCompany data={formData} onChange={setFormData} onNext={goNext} />
            )}
            {currentStep === 1 && (
              <StepSpecialties data={formData} onChange={setFormData} onNext={goNext} onBack={goBack} />
            )}
            {currentStep === 2 && (
              <StepOperations data={formData} onChange={setFormData} onNext={goNext} onBack={goBack} />
            )}
            {currentStep === 3 && (
              <StepSoftware data={formData} onChange={setFormData} onNext={goNext} onBack={goBack} />
            )}
            {currentStep === 4 && (
              <StepPricing data={formData} onChange={setFormData} onNext={goNext} onBack={goBack} />
            )}
            {currentStep === 5 && (
              <StepHistory data={formData} onChange={setFormData} onFinish={finishSetup} onBack={goBack} saving={saving} />
            )}
          </CardContent>
        </Card>

        <div className="text-center">
          <p className="text-[11px] text-muted-foreground font-mono">
            All data is encrypted and confidential. We never share your business information.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
