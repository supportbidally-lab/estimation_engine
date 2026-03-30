import { useState } from "react";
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
        <div className="w-full relative overflow-hidden">
          <div className="navy-gradient py-20 md:py-28 relative">
            <div className="absolute inset-0 opacity-[0.07] bg-[url('https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=1920&q=80')] bg-cover bg-center" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(44_54%_54%/0.06),transparent_50%)]" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,hsl(208_68%_16%/0.3),transparent_60%)]" />

            <div className="container mx-auto px-4 relative z-10 text-center">
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/[0.06] border border-white/10 text-white text-xs font-mono tracking-widest uppercase mb-10 backdrop-blur-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-gold-pulse" />
                AI-Powered &middot; Free &middot; 15 Minutes
              </div>
              <h1 className="text-4xl md:text-6xl lg:text-7xl font-display font-bold text-white mb-8 leading-[1.1] max-w-4xl mx-auto">
                Upload Drawings.<br className="hidden md:block" />
                AI Finds the Scope.<br className="hidden md:block" />
                Get an <span className="text-gold-gradient italic">Estimate + Reports.</span>
              </h1>
              <p className="text-base md:text-lg text-white/60 max-w-2xl mx-auto leading-relaxed font-light">
                Our AI reads your architectural PDFs exactly like our estimators do &mdash; Level &rarr; Room &rarr; Item. Then generates your Scope PDF, Excel workbook, and emails your formal estimate.
              </p>

              <div className="flex items-center justify-center gap-8 mt-12 text-white/30">
                <div className="text-center">
                  <div className="text-2xl font-display font-bold text-secondary">500+</div>
                  <div className="text-[10px] font-mono uppercase tracking-wider mt-1">Projects Estimated</div>
                </div>
                <div className="h-8 w-px bg-white/10" />
                <div className="text-center">
                  <div className="text-2xl font-display font-bold text-secondary">AWI</div>
                  <div className="text-[10px] font-mono uppercase tracking-wider mt-1">Gold Partner</div>
                </div>
                <div className="h-8 w-px bg-white/10" />
                <div className="text-center">
                  <div className="text-2xl font-display font-bold text-secondary">24hr</div>
                  <div className="text-[10px] font-mono uppercase tracking-wider mt-1">Quote Turnaround</div>
                </div>
              </div>
            </div>
          </div>
          <div className="h-1 w-full gold-gradient" />
        </div>
      )}

      <ProgressBar currentStep={state.step} />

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
