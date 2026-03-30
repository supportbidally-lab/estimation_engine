import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button, Card, CardContent } from "@/components/ui";
import { ArrowRight, ArrowLeft, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { useAnalyseDrawings } from "@workspace/api-client-react";
import type { FileData, ProjectInfo, ScopeData } from "@workspace/api-client-react";

interface Step3AnalysisProps {
  archFiles: FileData[];
  sampleFiles: FileData[];
  projectInfo: ProjectInfo | null;
  onNext: (scope: ScopeData) => void;
  onBack: () => void;
}

const steps = [
  "Reading uploaded architectural files...",
  "Identifying drawing types — Floor Plans, RCPs, Elevations...",
  "Extracting building levels and rooms...",
  "Identifying all millwork items per room...",
  "Reviewing sample work — detecting detailing complexity...",
  "Estimating drafting hours per scope item...",
  "Building structured scope-of-work matrix + crux summary..."
];

export function Step3Analysis({ archFiles, sampleFiles, projectInfo, onNext, onBack }: Step3AnalysisProps) {
  const [animStep, setAnimStep] = useState(0);
  const [scopeData, setScopeData] = useState<ScopeData | null>(null);
  
  const analyseMutation = useAnalyseDrawings();

  useEffect(() => {
    // Start animation sequence
    const interval = setInterval(() => {
      setAnimStep(prev => (prev < steps.length - 1 ? prev + 1 : prev));
    }, 2000);

    // Trigger API call
    analyseMutation.mutate({
      data: {
        archFiles,
        sampleFiles: sampleFiles.length > 0 ? sampleFiles : undefined,
        projectInfo: projectInfo || undefined
      }
    }, {
      onSuccess: (res) => {
        if (res.ok && res.scope) {
          setScopeData(res.scope);
        }
      }
    });

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isComplete = scopeData !== null && animStep === steps.length - 1;
  const isError = analyseMutation.isError || (analyseMutation.isSuccess && !analyseMutation.data.ok);

  // Auto-complete animation if API returns fast
  useEffect(() => {
    if (scopeData !== null && animStep < steps.length - 1) {
      setAnimStep(steps.length - 1);
    }
  }, [scopeData, animStep]);

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-display font-bold text-primary">AI is Reading Your Drawings</h2>
        <p className="text-muted-foreground text-lg">Analysing Level by Level · Room by Room · Item by Item</p>
      </div>

      <Card className="bg-primary text-white border-none shadow-2xl overflow-hidden relative">
        {/* Abstract background elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-secondary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-secondary/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/4" />

        <CardContent className="p-8 relative z-10">
          <div className="flex items-center gap-4 border-b border-white/10 pb-6 mb-6">
            <div className={`w-4 h-4 rounded-full bg-secondary ${!isComplete && !isError ? 'animate-gold-pulse' : ''}`} />
            <div>
              <h3 className="font-display text-xl font-bold text-white">A2Z Scope Extractor</h3>
              <p className="text-sm font-mono text-secondary">
                {isError ? "Analysis Failed" : isComplete ? "Analysis Complete ✓" : "Initializing Model..."}
              </p>
            </div>
          </div>

          {!isComplete && !isError ? (
            <div className="space-y-4">
              {steps.map((text, idx) => {
                const isActive = idx === animStep;
                const isDone = idx < animStep;
                const isPending = idx > animStep;

                return (
                  <motion.div 
                    key={idx}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: isPending ? 0.3 : 1, x: 0 }}
                    className={`flex items-center gap-4 p-3 rounded-lg transition-colors duration-500 ${isActive ? 'bg-white/10 border border-white/20' : 'border border-transparent'}`}
                  >
                    <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0">
                      {isDone ? (
                        <CheckCircle2 className="w-6 h-6 text-secondary" />
                      ) : isActive ? (
                        <Loader2 className="w-5 h-5 text-secondary animate-spin" />
                      ) : (
                        <div className="w-2 h-2 rounded-full bg-white/30" />
                      )}
                    </div>
                    <span className={`text-sm ${isActive ? 'text-white font-medium' : isDone ? 'text-white/70' : 'text-white/40'}`}>
                      {text}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          ) : isError ? (
            <div className="py-12 text-center space-y-4">
              <AlertCircle className="w-16 h-16 text-destructive mx-auto" />
              <h3 className="text-xl font-bold">Analysis Failed</h3>
              <p className="text-white/70">There was an error processing your drawings with the AI model. Please try again or contact support.</p>
              <div className="pt-4 flex justify-center gap-4">
                <Button variant="outline" onClick={onBack} className="text-primary bg-white hover:bg-gray-100">Go Back</Button>
                <Button variant="secondary" onClick={() => window.location.reload()}>Retry</Button>
              </div>
            </div>
          ) : (
            <AnimatePresence>
              <motion.div 
                initial={{ opacity: 0, y: 20 }} 
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                    <div className="text-xs text-white/50 mb-1 font-mono uppercase">Total Items</div>
                    <div className="text-3xl font-bold text-secondary">{scopeData?.totalItems}</div>
                  </div>
                  <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                    <div className="text-xs text-white/50 mb-1 font-mono uppercase">Base Hours</div>
                    <div className="text-3xl font-bold text-secondary">{scopeData?.totalBaseHours}</div>
                  </div>
                  <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                    <div className="text-xs text-white/50 mb-1 font-mono uppercase">Detail Level</div>
                    <div className="text-xl font-bold text-white mt-2">{scopeData?.detailingLevel || "Standard"}</div>
                  </div>
                  <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                    <div className="text-xs text-white/50 mb-1 font-mono uppercase">Levels Found</div>
                    <div className="text-3xl font-bold text-white">{scopeData?.levels?.length || 0}</div>
                  </div>
                </div>

                {scopeData?.projectCrux && (
                  <div className="bg-secondary/10 border-l-4 border-secondary p-4 rounded-r-lg">
                    <h4 className="text-xs font-mono text-secondary uppercase tracking-wider mb-2">Project Crux</h4>
                    <p className="text-sm text-white/90 leading-relaxed italic">{scopeData.projectCrux}</p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </CardContent>
      </Card>

      {isComplete && scopeData && (
        <motion.div 
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }} 
          className="flex justify-between pt-6 border-t border-border"
        >
          <Button variant="outline" size="lg" onClick={onBack}>
            <ArrowLeft className="mr-2 w-5 h-5" /> Back
          </Button>
          <Button size="lg" variant="secondary" onClick={() => onNext(scopeData)}>
            Confirm Parameters <ArrowRight className="ml-2 w-5 h-5" />
          </Button>
        </motion.div>
      )}
    </div>
  );
}
