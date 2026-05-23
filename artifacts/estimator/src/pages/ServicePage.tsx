import { useState } from "react";
import { SEOHead } from "@/components/seo/SEOHead";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ProgressBar } from "@/components/wizard/ProgressBar";
import { Step1Info } from "@/components/wizard/Step1Info";
import { Step2Upload } from "@/components/wizard/Step2Upload";
import { Step3Analysis } from "@/components/wizard/Step3Analysis";
import { Step4Params } from "@/components/wizard/Step4Params";
import { Step5Results } from "@/components/wizard/Step5Results";
import type { ProjectInfo, FileData, ScopeData, EstimateParams } from "@workspace/api-client-react";
import type { SampleProject } from "@/lib/sample-projects";
import { Button } from "@/components/ui";
import {
  ArrowRight, CheckCircle, Ruler, ClipboardList,
  MessageSquareWarning, BarChart3, Calculator, ShieldAlert,
} from "lucide-react";
import type { WizardState } from "./Home";

const serviceConfig = {
  takeoff: {
    title: "Online Takeoff",
    headline: "AI-Powered Quantity Takeoff",
    headlineAccent: "from Your Drawings.",
    description: "Upload architectural PDFs and get a detailed item-by-item millwork takeoff with quantities, dimensions, units, and drawing references — all extracted by AI in minutes.",
    icon: <Ruler className="w-8 h-8" />,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    features: ["Item-by-item extraction", "Quantities & dimensions", "Drawing references", "Category grouping", "PDF & Excel export"],
  },
  scope: {
    title: "Scope of Work",
    headline: "Structured Scope of Work",
    headlineAccent: "Analysis.",
    description: "Get a complete Floor → Room → Cabinet breakdown of every millwork element — categories, quantities, dimensions, and base shop hours organized for your manufacturing bid.",
    icon: <ClipboardList className="w-8 h-8" />,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    features: ["Level-Room-Item hierarchy", "Category classification", "Base hour estimates", "Room-by-room breakdown", "Branded PDF report"],
  },
  rfi: {
    title: "RFI Generation",
    headline: "Automatic RFI Log",
    headlineAccent: "Generation.",
    description: "Our AI identifies missing information, ambiguous details, and coordination gaps in your drawings — exported as a professional RFI log ready to send to the architect.",
    icon: <MessageSquareWarning className="w-8 h-8" />,
    color: "text-violet-400",
    bg: "bg-violet-500/10",
    features: ["Missing info detection", "Priority assignment", "Drawing references", "Discipline tagging", "Ready-to-send format"],
  },
  "project-report": {
    title: "Project Report",
    headline: "Detailed Project",
    headlineAccent: "Intelligence Report.",
    description: "Receive a comprehensive executive summary with complexity rating, drawing coverage matrix, scope analysis, and strategic recommendations for your millwork bid.",
    icon: <BarChart3 className="w-8 h-8" />,
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    features: ["Executive summary", "Complexity rating", "Drawing coverage", "Scope analysis", "Recommendations"],
  },
  estimation: {
    title: "Online Estimation",
    headline: "Ballpark Cost",
    headlineAccent: "Estimation.",
    description: "Get a detailed cost range with adjustable multipliers for detailing level, AWI grade, urgency, and software preference — delivered as a professional PDF and Excel workbook.",
    icon: <Calculator className="w-8 h-8" />,
    color: "text-rose-400",
    bg: "bg-rose-500/10",
    features: ["Hours breakdown", "Adjustable multipliers", "AWI grade factors", "Cost range output", "PDF + Excel reports"],
  },
  "risk-analysis": {
    title: "Risk Analysis",
    headline: "Risk Analysis &",
    headlineAccent: "Mitigation Report.",
    description: "Identify coordination issues, material risks, long-lead items, MEP conflicts, and constructability concerns before you commit to a bid — complete with severity ratings and mitigation strategies.",
    icon: <ShieldAlert className="w-8 h-8" />,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    features: ["Severity ratings", "Risk categories", "Mitigation strategies", "Long-lead flags", "MEP coordination"],
  },
} as const;

const seoMap: Record<string, { canonical: string; seoDesc: string }> = {
  takeoff: { canonical: "/takeoff", seoDesc: "AI-powered quantity takeoff from architectural PDF drawings. Get item-by-item millwork extraction with quantities, dimensions, and drawing references in minutes." },
  scope: { canonical: "/scope-of-work", seoDesc: "Automated scope of work analysis for millwork projects. Level-room-item hierarchy breakdown with categories, quantities, and base hour estimates." },
  rfi: { canonical: "/rfi-log", seoDesc: "AI-generated RFI log from architectural drawings. Automatically identify missing information, ambiguous details, and coordination gaps." },
  "project-report": { canonical: "/project-report", seoDesc: "Comprehensive project intelligence report with complexity rating, drawing coverage matrix, scope analysis, and strategic recommendations for millwork bids." },
  estimation: { canonical: "/estimation", seoDesc: "AI-powered ballpark cost estimation for millwork projects. Adjustable multipliers for detailing level, AWI grade, urgency, and software preference." },
  "risk-analysis": { canonical: "/risk-analysis", seoDesc: "Risk analysis and mitigation report for millwork projects. Identify coordination issues, material risks, long-lead items, and constructability concerns." },
};

export type ServiceType = keyof typeof serviceConfig;

const initialWizardState: WizardState = {
  step: 1,
  projectInfo: null,
  archFiles: [],
  sampleFiles: [],
  scope: null,
  params: {
    detailMult: 1.35,
    awiMult: 1.0,
    schedMult: 1.0,
    awiGrade: "Custom",
    software: "AutoCAD",
  },
};

export default function ServicePage({ serviceType }: { serviceType: ServiceType }) {
  const [state, setState] = useState<WizardState>(initialWizardState);
  const config = serviceConfig[serviceType];

  const updateState = (updates: Partial<WizardState>) => {
    setState((prev) => ({ ...prev, ...updates }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetAll = () => updateState(initialWizardState);

  const useSampleProject = (sample: SampleProject) => {
    updateState({
      projectInfo: sample.projectInfo,
      scope: sample.scope,
      archFiles: [],
      sampleFiles: [],
      step: 4,
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background relative">
      <SEOHead
        title={config.title + " — AI-Powered Millwork Analysis"}
        description={seoMap[serviceType]?.seoDesc || config.description}
        canonical={seoMap[serviceType]?.canonical}
      />
      <Header />

      {state.step === 1 && (
        <>
          <div className="w-full relative overflow-hidden">
            <div className="navy-gradient py-16 md:py-24 relative">
              <div className="absolute inset-0 opacity-[0.05] bg-[url('https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=1920&q=80')] bg-cover bg-center" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(44_54%_54%/0.06),transparent_50%)]" />

              <div className="container mx-auto px-4 relative z-10">
                <div className="max-w-4xl mx-auto text-center">
                  <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/[0.06] border border-white/10 text-white text-xs font-mono tracking-widest uppercase mb-8 backdrop-blur-sm">
                    <div className={`w-8 h-8 rounded-lg ${config.bg} ${config.color} flex items-center justify-center`}>
                      {config.icon}
                    </div>
                    {config.title}
                  </div>

                  <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold text-white mb-6 leading-[1.1]">
                    {config.headline}
                    <br className="hidden md:block" />
                    <span className="text-gold-gradient italic">{config.headlineAccent}</span>
                  </h1>

                  <p className="text-base md:text-lg text-white/60 max-w-2xl mx-auto leading-relaxed font-light mb-10">
                    {config.description}
                  </p>

                  <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
                    {config.features.map((f) => (
                      <div key={f} className="flex items-center gap-1.5 text-secondary/80 text-sm font-mono">
                        <CheckCircle className="w-3.5 h-3.5" />
                        {f}
                      </div>
                    ))}
                  </div>

                  <Button
                    size="lg"
                    className="px-10 py-6 text-base font-semibold shadow-xl shadow-secondary/20 gap-2"
                    onClick={() => {
                      document.getElementById("wizard-start")?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    Start {config.title}
                    <ArrowRight className="w-5 h-5" />
                  </Button>

                  <p className="text-white/30 text-xs font-mono mt-6">
                    Free to use — no credit card required. You'll also receive all 5 other deliverables.
                  </p>
                </div>
              </div>
            </div>
            <div className="h-1 w-full gold-gradient" />
          </div>
        </>
      )}

      <div id="wizard-start">
        <ProgressBar currentStep={state.step} />
      </div>

      <main className="flex-1 container mx-auto px-4 py-12">
        {state.step === 1 && (
          <Step1Info
            initialData={state.projectInfo}
            onNext={(info) => updateState({ projectInfo: info, step: 2 })}
          />
        )}

        {state.step === 2 && (
          <Step2Upload
            initialArchFiles={state.archFiles}
            initialSampleFiles={state.sampleFiles}
            onNext={(arch, sample) => updateState({ archFiles: arch, sampleFiles: sample, step: 3 })}
            onBack={() => updateState({ step: 1 })}
            onUseSample={useSampleProject}
          />
        )}

        {state.step === 3 && (
          <Step3Analysis
            archFiles={state.archFiles}
            sampleFiles={state.sampleFiles}
            projectInfo={state.projectInfo}
            onNext={(scope) => updateState({ scope, step: 4 })}
            onBack={() => updateState({ step: 2 })}
          />
        )}

        {state.step === 4 && (
          <Step4Params
            initialParams={state.params}
            scopeData={state.scope}
            onNext={(params, notes) =>
              updateState({
                params,
                projectInfo: state.projectInfo ? { ...state.projectInfo, notes } : null,
                step: 5,
              })
            }
            onBack={() => updateState({ step: state.archFiles.length > 0 ? 3 : 2 })}
          />
        )}

        {state.step === 5 && (
          <Step5Results
            scopeData={state.scope}
            projectInfo={state.projectInfo}
            params={state.params}
            onBack={() => updateState({ step: 4 })}
            onReset={resetAll}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}
