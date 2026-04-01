import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ProgressBar } from "@/components/wizard/ProgressBar";
import { Step1Info } from "@/components/wizard/Step1Info";
import { Step2Upload } from "@/components/wizard/Step2Upload";
import { Step3Analysis } from "@/components/wizard/Step3Analysis";
import { Step4Params } from "@/components/wizard/Step4Params";
import { Step5Results } from "@/components/wizard/Step5Results";
import { ServicesSection } from "@/components/landing/ServicesSection";
import { HowItWorks } from "@/components/landing/HowItWorks";
import type { ProjectInfo, FileData, ScopeData, EstimateParams } from "@workspace/api-client-react";
import type { SampleProject } from "@/lib/sample-projects";
import { Button } from "@/components/ui";
import { ArrowRight, Ruler, ClipboardList, MessageSquareWarning, BarChart3, Calculator, ShieldAlert, CheckCircle, FileCheck, MapPin, FileEdit, MessageCircle, Clock, DollarSign } from "lucide-react";

export type WizardState = {
  step: number;
  projectInfo: ProjectInfo | null;
  archFiles: FileData[];
  sampleFiles: FileData[];
  scope: ScopeData | null;
  params: EstimateParams;
}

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
    awiGrade: 'Custom',
    software: 'AutoCAD'
  }
};

const deliverables = [
  { icon: <Ruler className="w-4 h-4" />, label: "Online Takeoff" },
  { icon: <ClipboardList className="w-4 h-4" />, label: "Scope of Work" },
  { icon: <MessageSquareWarning className="w-4 h-4" />, label: "RFI Log" },
  { icon: <BarChart3 className="w-4 h-4" />, label: "Project Report" },
  { icon: <Calculator className="w-4 h-4" />, label: "Estimation" },
  { icon: <ShieldAlert className="w-4 h-4" />, label: "Risk Analysis" },
  { icon: <DollarSign className="w-4 h-4" />, label: "Bid Creator" },
];

export default function Home() {
  const [state, setState] = useState<WizardState>(initialWizardState);

  const updateState = (updates: Partial<WizardState>) => {
    setState(prev => ({ ...prev, ...updates }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
      <Header />
      
      {state.step === 1 && (
        <>
          <div className="w-full relative overflow-hidden">
            <div className="navy-gradient py-20 md:py-28 relative">
              <div className="absolute inset-0 opacity-[0.07] bg-[url('https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=1920&q=80')] bg-cover bg-center" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(44_54%_54%/0.06),transparent_50%)]" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,hsl(208_68%_16%/0.3),transparent_60%)]" />

              <div className="container mx-auto px-4 relative z-10 text-center">
                <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/[0.06] border border-white/10 text-white text-xs font-mono tracking-widest uppercase mb-10 backdrop-blur-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-gold-pulse" />
                  Your Ally in Bidding &mdash; AI-Powered Estimating
                </div>
                <h1 className="text-4xl md:text-6xl lg:text-7xl font-display font-bold text-white mb-8 leading-[1.1] max-w-5xl mx-auto">
                  Upload Drawings.<br className="hidden md:block" />
                  Get <span className="text-gold-gradient italic">Takeoff, Scope, RFIs,<br className="hidden md:block" /> Estimate & Risk Report.</span>
                </h1>
                <p className="text-base md:text-lg text-white/60 max-w-2xl mx-auto leading-relaxed font-light">
                  Our AI reads your architectural PDFs exactly like a senior estimator &mdash; extracting scope, generating RFIs, analyzing risks, and delivering a complete project intelligence package.
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3 mt-10">
                  {deliverables.map((d, i) => (
                    <div key={i} className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-white/70 text-xs font-mono">
                      <span className="text-secondary">{d.icon}</span>
                      {d.label}
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-center gap-8 mt-12 text-white/30">
                  <div className="text-center">
                    <div className="text-2xl font-display font-bold text-secondary">500+</div>
                    <div className="text-[10px] font-mono uppercase tracking-wider mt-1">Projects Analyzed</div>
                  </div>
                  <div className="h-8 w-px bg-white/10" />
                  <div className="text-center">
                    <div className="text-2xl font-display font-bold text-secondary">6</div>
                    <div className="text-[10px] font-mono uppercase tracking-wider mt-1">AI Reports</div>
                  </div>
                  <div className="h-8 w-px bg-white/10" />
                  <div className="text-center">
                    <div className="text-2xl font-display font-bold text-secondary">15 min</div>
                    <div className="text-[10px] font-mono uppercase tracking-wider mt-1">Turnaround</div>
                  </div>
                  <div className="h-8 w-px bg-white/10" />
                  <div className="text-center">
                    <div className="text-2xl font-display font-bold text-secondary">AWI</div>
                    <div className="text-[10px] font-mono uppercase tracking-wider mt-1">Gold Partner</div>
                  </div>
                </div>

                <div className="mt-12">
                  <Button
                    size="lg"
                    className="px-10 py-6 text-base font-semibold shadow-xl shadow-secondary/20 gap-2"
                    onClick={() => {
                      document.getElementById('wizard-start')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    Start Your Project Analysis
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                </div>
              </div>
            </div>
            <div className="h-1 w-full gold-gradient" />
          </div>

          <ServicesSection />
          <HowItWorks />

          <section className="py-16 bg-background">
            <div className="container mx-auto px-4">
              <div className="text-center mb-12 space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 border border-secondary/20 text-xs font-mono text-gold-dim tracking-wider uppercase">
                  <Clock className="w-3.5 h-3.5" />
                  Coming Soon
                </div>
                <h2 className="text-3xl md:text-4xl font-display font-bold text-primary">
                  More Tools <span className="text-gold-gradient italic">on the Way.</span>
                </h2>
                <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                  We're building the complete millwork project management suite. Here's what's next from Bidally AI.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 max-w-6xl mx-auto">
                {[
                  { icon: <FileCheck className="w-6 h-6" />, title: "Submittal Management", desc: "Track, review, and manage millwork submittals from creation through approval — with version control and automated status tracking.", color: "bg-indigo-500/10 text-indigo-600", accent: "bg-indigo-500" },
                  { icon: <MapPin className="w-6 h-6" />, title: "Field Verification", desc: "Digital field measurement workflows with photo documentation, dimension verification, and discrepancy flagging before fabrication.", color: "bg-teal-500/10 text-teal-600", accent: "bg-teal-500" },
                  { icon: <FileEdit className="w-6 h-6" />, title: "Online PDF Editor", desc: "Mark up, annotate, and redline architectural drawings directly in the browser — with measurement tools and cloud collaboration.", color: "bg-orange-500/10 text-orange-600", accent: "bg-orange-500" },
                  { icon: <MessageCircle className="w-6 h-6" />, title: "RFI Management", desc: "Create, track, and resolve RFIs with full audit trail, deadline tracking, and automated follow-ups to keep your project moving.", color: "bg-pink-500/10 text-pink-600", accent: "bg-pink-500" },
                ].map((product, i) => (
                  <div
                    key={i}
                    className="relative rounded-xl border border-border/60 bg-card overflow-hidden group animate-fade-up"
                    style={{ animationDelay: `${i * 100}ms` }}
                  >
                    <div className={`h-1 w-full ${product.accent} opacity-30`} />
                    <div className="p-6 space-y-4">
                      <div className={`w-12 h-12 rounded-2xl ${product.color} flex items-center justify-center`}>
                        {product.icon}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-display font-bold text-base text-primary">{product.title}</h3>
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed">{product.desc}</p>
                      </div>
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary/10 border border-secondary/20">
                        <Clock className="w-3 h-3 text-secondary" />
                        <span className="text-[10px] font-mono uppercase tracking-wider text-gold-dim font-medium">Coming Soon</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="py-16 bg-cream">
            <div className="container mx-auto px-4">
              <div className="navy-gradient rounded-2xl p-10 md:p-16 text-center relative overflow-hidden">
                <div className="absolute top-0 right-0 w-80 h-80 bg-secondary/[0.06] rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
                <div className="absolute bottom-0 left-0 w-60 h-60 bg-secondary/[0.04] rounded-full blur-3xl translate-y-1/2 -translate-x-1/4" />
                <div className="relative z-10">
                  <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">
                    Ready to Get Your <span className="text-gold-gradient italic">Project Package?</span>
                  </h2>
                  <p className="text-white/50 text-lg max-w-xl mx-auto mb-4">
                    Upload your drawings and receive all six reports in under 15 minutes. Free to try — no credit card required.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-4 mb-8">
                    {["Online Takeoff", "Scope of Work", "RFI Generation", "Project Report", "Cost Estimate", "Risk Analysis"].map((item) => (
                      <div key={item} className="flex items-center gap-1.5 text-secondary/80 text-sm font-mono">
                        <CheckCircle className="w-3.5 h-3.5" />
                        {item}
                      </div>
                    ))}
                  </div>
                  <Button
                    size="lg"
                    variant="secondary"
                    className="px-10 py-6 text-base font-bold shadow-xl shadow-secondary/30 gap-2"
                    onClick={() => {
                      document.getElementById('wizard-start')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    Start Free Analysis
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                </div>
              </div>
            </div>
          </section>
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
            onNext={(params, notes) => updateState({ 
              params, 
              projectInfo: state.projectInfo ? { ...state.projectInfo, notes } : null,
              step: 5 
            })}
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
