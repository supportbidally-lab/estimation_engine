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
      
      {/* Hero Section - Only show on step 1 */}
      {state.step === 1 && (
        <div className="w-full bg-primary relative overflow-hidden py-24 border-b-4 border-secondary">
          {/* Using Unsplash for abstract architectural feel since hero-bg generation is parallel */}
          {/* landing page hero subtle architectural blueprint dark navy */}
          <div className="absolute inset-0 opacity-20 bg-[url('https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=1920&q=80')] bg-cover bg-center mix-blend-overlay" />
          {/* Also apply the generated image if available */}
          <div className="absolute inset-0 opacity-40 bg-[url('/images/hero-bg.png')] bg-cover bg-center" />
          
          <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/80 to-transparent" />
          
          <div className="container mx-auto px-4 relative z-10 text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 text-white text-sm font-medium mb-8 backdrop-blur-sm">
              <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
              AI-Powered · Free · 15 Min
            </div>
            <h1 className="text-4xl md:text-6xl font-display font-bold text-white mb-6 leading-tight max-w-4xl mx-auto">
              Upload Drawings.<br className="hidden md:block" />
              AI Finds the Scope.<br className="hidden md:block" />
              Get an <span className="text-secondary italic">Estimate + Reports.</span>
            </h1>
            <p className="text-lg md:text-xl text-white/80 max-w-2xl mx-auto leading-relaxed">
              Our AI reads your architectural PDFs exactly like our estimators do — Level → Room → Item. Then generates your Scope PDF, Excel workbook, and emails your formal estimate.
            </p>
          </div>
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
