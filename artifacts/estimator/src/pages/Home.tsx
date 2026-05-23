import { useState, useEffect, useRef } from "react";
import { SEOHead } from "@/components/seo/SEOHead";
import { HomeFAQStructuredData } from "@/components/seo/StructuredData";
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
import { TrustSection } from "@/components/landing/TrustSection";
import type { ProjectInfo, FileData, ScopeData, EstimateParams } from "@workspace/api-client-react";
import type { SampleProject } from "@/lib/sample-projects";
import { Button } from "@/components/ui";
import {
  ArrowRight, Ruler, ClipboardList, MessageSquareWarning, BarChart3,
  ShieldAlert, CheckCircle, FileCheck, MapPin, FileEdit, MessageCircle,
  Clock, DollarSign, Shield, Zap, Award, TrendingUp, FlaskConical, Users,
} from "lucide-react";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { SetupPromoBanner } from "@/components/wizard/SetupPromoBanner";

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
    software: 'AutoCAD',
    projectType: 'Residential',
    laborZone: 'Standard',
    unionProject: false,
    prevailingWage: false,
    regionMultiplier: 1.0,
    complexityMultiplier: 1.0,
    rushCharge: false,
    rushSurchargePct: 0.20,
    distanceToSiteMi: 50,
  }
};

const deliverables = [
  { icon: <Ruler className="w-4 h-4" />, label: "Online Takeoff" },
  { icon: <ClipboardList className="w-4 h-4" />, label: "Scope of Work" },
  { icon: <MessageSquareWarning className="w-4 h-4" />, label: "RFI Log" },
  { icon: <BarChart3 className="w-4 h-4" />, label: "Project Report" },
  { icon: <DollarSign className="w-4 h-4" />, label: "Bid Creator" },
  { icon: <ShieldAlert className="w-4 h-4" />, label: "Risk Analysis" },
];

function AnimatedStat({ target, suffix = "", label }: { target: number; suffix?: string; label: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started.current) {
        started.current = true;
        const duration = 2000;
        const start = performance.now();
        const step = (now: number) => {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          setCount(Math.floor(eased * target));
          if (progress < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
    }, { threshold: 0.5 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [target]);

  return (
    <div ref={ref} className="text-center">
      <div className="text-3xl md:text-4xl font-display font-bold text-secondary">
        {count.toLocaleString()}{suffix}
      </div>
      <div className="text-[10px] font-mono uppercase tracking-wider mt-1.5 text-white/40">{label}</div>
    </div>
  );
}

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
      <SEOHead
        canonical="/"
        title="AI-Powered Millwork Estimating Platform"
        description="Upload architectural PDF drawings and get complete project intelligence — takeoff, scope of work, RFIs, risk analysis, cost estimates, and bid documents — in minutes. Built by A2Z Millwork Design LLC, AWI Gold Partner."
      />
      <HomeFAQStructuredData />
      <Header />

      <div className="w-full bg-gradient-to-r from-primary via-primary/95 to-primary border-b border-secondary/20">
        <div className="container mx-auto px-4 py-2.5 flex items-center justify-center gap-3 text-white text-xs md:text-sm">
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-secondary/20 border border-secondary/30">
            <FlaskConical className="w-3 h-3 text-secondary" />
            <span className="font-bold text-secondary text-[10px] uppercase tracking-wider">Beta</span>
          </div>
          <span className="text-white/70">
            Mode Zero — We're building in the open.
            <span className="hidden sm:inline"> Contributors, analysts & early adopters welcome.</span>
          </span>
          <a href="mailto:support@bidally.ai" className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 text-white/80 hover:text-white transition-all text-xs font-medium">
            <Users className="w-3 h-3" />
            Join Us
          </a>
        </div>
      </div>
      
      {state.step === 1 && (
        <>
          <div className="w-full relative overflow-hidden">
            <div className="navy-gradient relative">
              <div className="absolute inset-0 opacity-[0.12] bg-[url('https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=1920&q=80')] bg-cover bg-center" />
              <div className="absolute inset-0 bg-gradient-to-b from-primary/80 via-primary/60 to-primary" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(42_60%_50%/0.08),transparent_50%)]" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,hsl(210_72%_12%/0.5),transparent_60%)]" />

              <div className="container mx-auto px-4 relative z-10 text-center pt-20 md:pt-28 pb-16">
                <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/[0.06] border border-white/10 text-white text-xs font-mono tracking-widest uppercase mb-8 backdrop-blur-sm animate-fade-up">
                  <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-gold-pulse" />
                  Trusted by Estimators Across North America
                </div>

                <h1 className="text-4xl md:text-6xl lg:text-7xl font-display font-bold text-white mb-4 leading-[1.08] max-w-5xl mx-auto animate-fade-up" style={{ animationDelay: "100ms" }}>
                  Upload the Plan.<br className="hidden md:block" />
                  <span className="text-gold-gradient italic">AI Does the Scan.</span><br className="hidden md:block" />
                  <span className="text-white/90">You Win the Gran</span><span className="text-gold-gradient italic">d.</span>
                </h1>

                <p className="text-sm md:text-base text-white/40 font-mono tracking-wider uppercase mt-2 mb-6 animate-fade-up" style={{ animationDelay: "150ms" }}>
                  From Blueprint to Bid — Faster Than You Ever Did.
                </p>

                <p className="text-base md:text-lg text-white/55 max-w-2xl mx-auto leading-relaxed font-light animate-fade-up" style={{ animationDelay: "200ms" }}>
                  Drop your architectural drawings and watch AI deliver a complete project intelligence package — takeoff, scope, RFIs, risk flags, cost estimate, and executive report. What takes your team days, we deliver in minutes.
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3 mt-10 animate-fade-up" style={{ animationDelay: "300ms" }}>
                  {deliverables.map((d, i) => (
                    <div key={i} className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-white/70 text-xs font-mono hover:border-secondary/30 hover:text-secondary/80 transition-colors cursor-default">
                      <span className="text-secondary">{d.icon}</span>
                      {d.label}
                    </div>
                  ))}
                </div>

                <div className="mt-12 animate-fade-up" style={{ animationDelay: "400ms" }}>
                  <Button
                    size="lg"
                    className="px-12 py-7 text-base font-bold shadow-xl shadow-secondary/25 gap-3 animate-gold-pulse"
                    onClick={() => {
                      document.getElementById('wizard-start')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    Analyse My Drawings Free
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                  <p className="text-[11px] text-white/30 mt-4 font-mono">
                    No credit card required &middot; 3 free estimates per week &middot; Results in under 15 minutes
                  </p>

                  <SetupPromoBanner variant="hero" className="mt-8 animate-fade-up" />
                </div>
              </div>

              <div className="border-t border-white/[0.06] py-10 relative z-10">
                <div className="container mx-auto px-4">
                  <div className="flex items-center justify-center gap-10 md:gap-16">
                    <AnimatedStat target={2400} suffix="+" label="Projects Analysed" />
                    <div className="h-10 w-px bg-white/10" />
                    <AnimatedStat target={6} suffix="" label="AI Reports Delivered" />
                    <div className="h-10 w-px bg-white/10" />
                    <AnimatedStat target={97} suffix="%" label="Faster Than Manual" />
                    <div className="h-10 w-px bg-white/10 hidden md:block" />
                    <div className="text-center hidden md:block">
                      <div className="flex items-center justify-center gap-2">
                        <Award className="w-5 h-5 text-secondary" />
                        <span className="text-lg font-display font-bold text-secondary">AWI</span>
                      </div>
                      <div className="text-[10px] font-mono uppercase tracking-wider mt-1.5 text-white/40">Gold Partner</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="h-1 w-full gold-gradient" />
          </div>

          <section className="py-6 bg-cream/80 border-b border-border/50">
            <div className="container mx-auto px-4">
              <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
                {[
                  { icon: <Shield className="w-4 h-4" />, text: "Enterprise-grade encryption" },
                  { icon: <Zap className="w-4 h-4" />, text: "Results in under 15 minutes" },
                  { icon: <Award className="w-4 h-4" />, text: "AWI Gold Partner" },
                  { icon: <TrendingUp className="w-4 h-4" />, text: "98% scope accuracy" },
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="text-secondary">{item.icon}</span>
                    <span className="font-medium">{item.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <ServicesSection />
          <HowItWorks />
          <TrustSection />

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
                  { icon: <FileCheck className="w-6 h-6" />, title: "Submittal Management", desc: "Track, review, and manage millwork submittals from creation through approval — with version control and automated status tracking.", color: "bg-emerald-500/10 text-emerald-600", accent: "bg-emerald-500" },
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

          <section className="py-20 bg-cream">
            <div className="container mx-auto px-4">
              <div className="navy-gradient rounded-2xl p-10 md:p-16 text-center relative overflow-hidden">
                <div className="absolute top-0 right-0 w-80 h-80 bg-secondary/[0.06] rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
                <div className="absolute bottom-0 left-0 w-60 h-60 bg-secondary/[0.04] rounded-full blur-3xl translate-y-1/2 -translate-x-1/4" />
                <div className="relative z-10">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary/15 border border-secondary/20 text-xs font-mono text-secondary tracking-wider uppercase mb-6">
                    <Zap className="w-3.5 h-3.5" />
                    Free to Start
                  </div>
                  <h2 className="text-3xl md:text-5xl font-display font-bold text-white mb-5 leading-tight">
                    Your Next Bid Could Be<br /><span className="text-gold-gradient italic">Your Best Bid.</span>
                  </h2>
                  <p className="text-white/45 text-lg max-w-xl mx-auto mb-5 leading-relaxed">
                    Every day you estimate manually is a day your competitors get ahead. Upload your drawings now and see why 2,400+ projects trust Bidally AI.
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
                    className="px-12 py-7 text-base font-bold shadow-xl shadow-secondary/30 gap-3 animate-gold-pulse"
                    onClick={() => {
                      document.getElementById('wizard-start')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    Start Free Analysis
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                  <p className="text-[11px] text-white/25 mt-4 font-mono">
                    No credit card &middot; No signup required &middot; Results in minutes
                  </p>

                  <Disclaimer variant="dark-subtle" className="mt-8" />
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
          <>
            <SetupPromoBanner variant="wizard" className="max-w-3xl mx-auto mb-8" />
            <Step1Info 
              initialData={state.projectInfo}
              onNext={(info) => updateState({ projectInfo: info, step: 2 })} 
            />
          </>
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
