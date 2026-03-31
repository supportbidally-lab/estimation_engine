import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button, Card, CardContent } from "@/components/ui";
import { ArrowRight, ArrowLeft, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { WaitingAnimation } from "./WaitingAnimation";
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
  "Generating RFIs for missing information & coordination gaps...",
  "Running risk analysis — materials, scheduling, MEP conflicts...",
  "Reviewing sample work — detecting detailing complexity...",
  "Estimating drafting hours per scope item...",
  "Building scope matrix, project report & deliverable package..."
];

export function Step3Analysis({ archFiles, sampleFiles, projectInfo, onNext, onBack }: Step3AnalysisProps) {
  const [animStep, setAnimStep] = useState(0);
  const [scopeData, setScopeData] = useState<ScopeData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [serverMessage, setServerMessage] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const handleRetry = () => {
    setError(null);
    setScopeData(null);
    setAnimStep(0);
    setServerMessage(null);
    setAttempt(prev => prev + 1);
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setAnimStep(prev => (prev < steps.length - 1 ? prev + 1 : prev));
    }, 2000);

    const controller = new AbortController();
    abortRef.current = controller;

    const runAnalysis = async () => {
      try {
        const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");
        const response = await fetch(`${baseUrl}/api/analyse`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            archFiles,
            sampleFiles: sampleFiles.length > 0 ? sampleFiles : undefined,
            projectInfo: projectInfo || undefined,
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          setError(`Server error: ${response.status}`);
          return;
        }

        const reader = response.body?.getReader();
        if (!reader) {
          setError("Unable to read response stream");
          return;
        }

        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const jsonStr = line.slice(6).trim();
            if (!jsonStr) continue;

            try {
              const event = JSON.parse(jsonStr);
              if (event.type === "progress") {
                setServerMessage(event.message);
              } else if (event.type === "result") {
                if (event.ok && event.scope) {
                  setScopeData(event.scope as ScopeData);
                } else {
                  setError(event.error || "Analysis returned no results");
                }
              }
            } catch {
              // ignore parse errors for heartbeats or partial data
            }
          }
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Analysis request failed");
      }
    };

    runAnalysis();

    return () => {
      clearInterval(interval);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  const isComplete = scopeData !== null && animStep === steps.length - 1;
  const isError = error !== null;

  useEffect(() => {
    if (scopeData !== null && animStep < steps.length - 1) {
      setAnimStep(steps.length - 1);
    }
  }, [scopeData, animStep]);

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 border border-secondary/20 text-xs font-mono text-gold-dim tracking-wider uppercase">
          Step 3 of 5
        </div>
        <h2 className="text-3xl md:text-4xl font-display font-bold text-primary">AI is Reading Your Drawings</h2>
        <p className="text-muted-foreground text-lg">Analysing Level by Level &middot; Room by Room &middot; Item by Item</p>
      </div>

      <Card className="navy-gradient text-white border-none shadow-2xl overflow-hidden relative">
        <div className="h-1 w-full gold-gradient" />
        <div className="absolute top-0 right-0 w-80 h-80 bg-secondary/[0.04] rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
        <div className="absolute bottom-0 left-0 w-60 h-60 bg-secondary/[0.03] rounded-full blur-3xl translate-y-1/2 -translate-x-1/4" />

        <CardContent className="p-8 relative z-10">
          <div className="flex items-center gap-4 border-b border-white/8 pb-6 mb-6">
            <div className={`w-3 h-3 rounded-full bg-secondary ${!isComplete && !isError ? 'animate-gold-pulse' : ''}`} />
            <div>
              <h3 className="font-display text-xl font-bold text-white">A2Z Scope Extractor</h3>
              <p className="text-xs font-mono text-secondary/80 mt-0.5">
                {isError ? "Analysis Failed" : isComplete ? "Analysis Complete" : serverMessage || "Initializing Model..."}
              </p>
            </div>
          </div>

          {!isComplete && !isError ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  {steps.map((text, idx) => {
                    const isActive = idx === animStep;
                    const isDone = idx < animStep;
                    const isPending = idx > animStep;

                    return (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: isPending ? 0.25 : 1, x: 0 }}
                        className={`flex items-center gap-3 p-2.5 rounded-xl transition-all duration-500 ${isActive ? 'bg-white/[0.06] border border-white/10' : 'border border-transparent'}`}
                      >
                        <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0">
                          {isDone ? (
                            <CheckCircle2 className="w-4 h-4 text-secondary" />
                          ) : isActive ? (
                            <Loader2 className="w-4 h-4 text-secondary animate-spin" />
                          ) : (
                            <div className="w-1.5 h-1.5 rounded-full bg-white/20" />
                          )}
                        </div>
                        <span className={`text-xs ${isActive ? 'text-white font-medium' : isDone ? 'text-white/50' : 'text-white/25'}`}>
                          {text}
                        </span>
                      </motion.div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-center border-l border-white/[0.06] pl-6">
                  <WaitingAnimation />
                </div>
              </div>
            </div>
          ) : isError ? (
            <div className="py-12 text-center space-y-4">
              <AlertCircle className="w-16 h-16 text-destructive mx-auto" />
              <h3 className="text-xl font-display font-bold">Analysis Failed</h3>
              <p className="text-white/60 max-w-md mx-auto">There was an error processing your drawings with the AI model. Please try again or contact support.</p>
              <div className="pt-4 flex justify-center gap-4">
                <Button variant="outline" onClick={onBack} className="text-primary bg-white hover:bg-gray-100">Go Back</Button>
                <Button variant="secondary" onClick={handleRetry}>Retry</Button>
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
                  <div className="bg-white/[0.04] rounded-xl p-4 border border-white/8">
                    <div className="text-[10px] text-white/40 mb-1.5 font-mono uppercase tracking-wider">Total Items</div>
                    <div className="text-3xl font-display font-bold text-secondary">{scopeData?.totalItems}</div>
                  </div>
                  <div className="bg-white/[0.04] rounded-xl p-4 border border-white/8">
                    <div className="text-[10px] text-white/40 mb-1.5 font-mono uppercase tracking-wider">Base Hours</div>
                    <div className="text-3xl font-display font-bold text-secondary">{scopeData?.totalBaseHours}</div>
                  </div>
                  <div className="bg-white/[0.04] rounded-xl p-4 border border-white/8">
                    <div className="text-[10px] text-white/40 mb-1.5 font-mono uppercase tracking-wider">Detail Level</div>
                    <div className="text-lg font-display font-bold text-white mt-2">{scopeData?.detailingLevel || "Standard"}</div>
                  </div>
                  <div className="bg-white/[0.04] rounded-xl p-4 border border-white/8">
                    <div className="text-[10px] text-white/40 mb-1.5 font-mono uppercase tracking-wider">Levels Found</div>
                    <div className="text-3xl font-display font-bold text-white">{scopeData?.levels?.length || 0}</div>
                  </div>
                </div>

                {scopeData?.projectCrux && (
                  <div className="bg-secondary/[0.06] border-l-2 border-secondary p-5 rounded-r-xl">
                    <h4 className="text-[10px] font-mono text-secondary uppercase tracking-[0.2em] mb-2">Project Crux</h4>
                    <p className="text-sm text-white/70 leading-relaxed italic">{scopeData.projectCrux}</p>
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
          <Button size="lg" variant="secondary" onClick={() => onNext(scopeData)} className="group px-8 font-semibold shadow-md shadow-secondary/20">
            Confirm Parameters <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Button>
        </motion.div>
      )}
    </div>
  );
}
