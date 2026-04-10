import { useEffect, useState, useRef, useCallback } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { motion, AnimatePresence } from "framer-motion";
import { Button, Card, CardContent } from "@/components/ui";
import { ArrowRight, ArrowLeft, Loader2, CheckCircle2, AlertCircle, UserPlus, Zap, FileText, Shield, BarChart3, Lock, Info } from "lucide-react";
import { WaitingAnimation } from "./WaitingAnimation";
import type { FileData, ProjectInfo, ScopeData } from "@workspace/api-client-react";

interface Step3AnalysisProps {
  archFiles: FileData[];
  sampleFiles: FileData[];
  projectInfo: ProjectInfo | null;
  onNext: (scope: ScopeData) => void;
  onBack: () => void;
}

const progressStages = [
  { threshold: 5, label: "Preparing drawings for analysis..." },
  { threshold: 10, label: "Splitting PDF pages into chunks..." },
  { threshold: 20, label: "Building AI analysis batches..." },
  { threshold: 30, label: "AI is reading your drawings..." },
  { threshold: 50, label: "Extracting millwork scope item by item..." },
  { threshold: 70, label: "Processing RFIs and risk analysis..." },
  { threshold: 80, label: "Merging results from all batches..." },
  { threshold: 90, label: "Finalizing scope matrix & deliverables..." },
  { threshold: 100, label: "Analysis complete!" },
];

export function Step3Analysis({ archFiles, sampleFiles, projectInfo, onNext, onBack }: Step3AnalysisProps) {
  const { isAuthenticated, login } = useAuth();
  const [scopeData, setScopeData] = useState<ScopeData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [progress, setProgress] = useState(0);
  const [serverMessage, setServerMessage] = useState("Initializing...");
  const abortRef = useRef(false);
  const jobIdRef = useRef<string | null>(null);

  const handleRetry = () => {
    setError(null);
    setScopeData(null);
    setProgress(0);
    setServerMessage("Initializing...");
    jobIdRef.current = null;
    abortRef.current = false;
    setAttempt(prev => prev + 1);
  };

  const pollStatus = useCallback(async (jobId: string) => {
    const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");
    const pollStart = Date.now();
    const MAX_POLL_MS = 20 * 60 * 1000;
    while (!abortRef.current) {
      if (Date.now() - pollStart > MAX_POLL_MS) {
        setError("Analysis timed out after 20 minutes. Please retry with fewer or smaller files.");
        return;
      }
      try {
        const res = await fetch(`${baseUrl}/api/analyse/status/${jobId}`);
        const data = await res.json();

        if (data.status === "not_found") {
          setError("Analysis job was lost. Please retry.");
          return;
        }

        setProgress(data.progress || 0);
        if (data.message) setServerMessage(data.message);

        if (data.status === "done" && data.scope) {
          setScopeData(data.scope as ScopeData);
          try {
            const creditsRes = await fetch(`${baseUrl}/api/pricing/credits`);
            const creditsData = await creditsRes.json();
            const userTier = creditsData.tier || "community";
            await fetch(`${baseUrl}/api/pricing/consume-bid`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ tier: userTier, jobId }),
            });
          } catch {}
          return;
        }

        if (data.status === "error") {
          setError(data.error || "Analysis failed");
          return;
        }
      } catch {
        // network blip, keep polling
      }

      await new Promise(r => setTimeout(r, 1500));
    }
  }, []);

  useEffect(() => {
    abortRef.current = false;

    const base64ToBlob = (b64: string, mime: string) => {
      const byteChars = atob(b64);
      const byteArr = new Uint8Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) byteArr[i] = byteChars.charCodeAt(i);
      return new Blob([byteArr], { type: mime || "application/pdf" });
    };

    const runAnalysis = async () => {
      try {
        const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");

        setServerMessage("Creating upload session...");
        const sessionRes = await fetch(`${baseUrl}/api/analyse/upload-session`, { method: "POST" });
        if (!sessionRes.ok) { setError(`Server error creating session: ${sessionRes.status}`); return; }
        const { sessionId } = await sessionRes.json();

        const CHUNK_SIZE = 3 * 1024 * 1024;
        const allFiles = [
          ...archFiles.map(f => ({ ...f, field: "archFiles" as const })),
          ...sampleFiles.map(f => ({ ...f, field: "sampleFiles" as const })),
        ];
        const totalFiles = allFiles.length;

        for (let i = 0; i < totalFiles; i++) {
          if (abortRef.current) return;
          const f = allFiles[i];

          const fullBlob = base64ToBlob(f.data, f.type);
          const totalParts = Math.ceil(fullBlob.size / CHUNK_SIZE);

          for (let p = 0; p < totalParts; p++) {
            if (abortRef.current) return;
            const start = p * CHUNK_SIZE;
            const end = Math.min(start + CHUNK_SIZE, fullBlob.size);
            const slice = fullBlob.slice(start, end, fullBlob.type);

            if (totalParts > 1) {
              setServerMessage(`Uploading ${f.name} (part ${p + 1}/${totalParts})`);
            } else {
              setServerMessage(`Uploading file ${i + 1}/${totalFiles}: ${f.name}`);
            }
            setProgress(Math.round(((i + p / totalParts) / totalFiles) * 5));

            const chunkForm = new FormData();
            chunkForm.append("sessionId", sessionId);
            chunkForm.append("field", f.field);
            chunkForm.append("fileName", f.name);
            chunkForm.append("partIndex", String(p));
            chunkForm.append("totalParts", String(totalParts));
            chunkForm.append("file", slice, f.name);

            const chunkRes = await fetch(`${baseUrl}/api/analyse/upload-chunk`, {
              method: "POST",
              body: chunkForm,
            });
            if (!chunkRes.ok) {
              const errBody = await chunkRes.json().catch(() => ({}));
              setError(`Upload failed for ${f.name}: ${(errBody as any).error || chunkRes.status}`);
              return;
            }
          }
        }

        if (abortRef.current) return;
        setServerMessage("All files uploaded — starting analysis...");

        const response = await fetch(`${baseUrl}/api/analyse`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId,
            projectInfo: projectInfo || undefined,
          }),
        });

        if (!response.ok) {
          setError(`Server error: ${response.status}`);
          return;
        }

        const data = await response.json();
        if (data.ok && data.jobId) {
          jobIdRef.current = data.jobId;
          setProgress(5);
          setServerMessage("Analysis started — preparing your drawings...");
          pollStatus(data.jobId);
        } else {
          setError(data.error || "Failed to start analysis");
        }
      } catch (err: unknown) {
        if (abortRef.current) return;
        setError(err instanceof Error ? err.message : "Analysis request failed");
      }
    };

    runAnalysis();

    return () => {
      abortRef.current = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  const isComplete = scopeData !== null;
  const isError = error !== null;

  const currentStage = progressStages.findLast(s => progress >= s.threshold) || progressStages[0];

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
            <div className="flex-1">
              <h3 className="font-display text-xl font-bold text-white">A2Z Scope Extractor</h3>
              <p className="text-xs font-mono text-secondary/80 mt-0.5">
                {isError ? "Analysis Failed" : isComplete ? "Analysis Complete" : serverMessage}
              </p>
            </div>
            {!isComplete && !isError && (
              <div className="text-right">
                <div className="text-2xl font-display font-bold text-secondary">{progress}%</div>
              </div>
            )}
          </div>

          {!isComplete && !isError ? (
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="w-full bg-white/[0.08] rounded-full h-3 overflow-hidden">
                  <motion.div
                    className="h-full gold-gradient rounded-full"
                    initial={{ width: "0%" }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                  />
                </div>
                <div className="text-xs text-white/50 font-mono">{currentStage.label}</div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  {progressStages.slice(0, -1).map((stage, idx) => {
                    const isDone = progress >= (progressStages[idx + 1]?.threshold ?? 101);
                    const isActive = progress >= stage.threshold && !isDone;

                    return (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: progress >= stage.threshold ? 1 : 0.25, x: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        className={`flex items-center gap-3 p-2 rounded-lg transition-all duration-500 ${isActive ? 'bg-white/[0.06] border border-white/10' : 'border border-transparent'}`}
                      >
                        <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0">
                          {isDone ? (
                            <CheckCircle2 className="w-4 h-4 text-secondary" />
                          ) : isActive ? (
                            <Loader2 className="w-4 h-4 text-secondary animate-spin" />
                          ) : (
                            <div className="w-1.5 h-1.5 rounded-full bg-white/20" />
                          )}
                        </div>
                        <span className={`text-xs ${isActive ? 'text-white font-medium' : isDone ? 'text-white/50' : 'text-white/25'}`}>
                          {stage.label}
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
              <p className="text-white/60 max-w-md mx-auto">{error || "There was an error processing your drawings. Please try again."}</p>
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

                <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                  <Info className="w-4 h-4 text-secondary/60 shrink-0 mt-0.5" />
                  <p className="text-[10.5px] text-white/40 leading-relaxed">
                    <span className="font-semibold text-secondary/70">Note:</span> AI-extracted scope is a powerful starting point — not a final estimate. Have your estimator cross-check quantities and specs before bidding.
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </CardContent>
      </Card>

      {isComplete && scopeData && !isAuthenticated && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="border-secondary/30 bg-gradient-to-br from-amber-50/80 via-white to-white shadow-lg overflow-hidden">
            <div className="h-1 w-full gold-gradient" />
            <CardContent className="p-6 md:p-8">
              <div className="flex flex-col md:flex-row items-start gap-6">
                <div className="w-14 h-14 rounded-2xl bg-secondary/10 border border-secondary/20 flex items-center justify-center shrink-0">
                  <UserPlus className="w-7 h-7 text-secondary" />
                </div>
                <div className="flex-1 space-y-4">
                  <div>
                    <h3 className="text-xl font-display font-bold text-primary">
                      Unlock Your Full Analysis
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                      You're seeing a <strong>summary-level scope</strong> right now. Create a free account to unlock a
                      more precise, tailored estimate with every detail your bid needs.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex items-start gap-2.5">
                      <div className="w-6 h-6 rounded-lg bg-secondary/10 flex items-center justify-center shrink-0 mt-0.5">
                        <FileText className="w-3.5 h-3.5 text-secondary" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-primary leading-tight">Full Detailed Scope</p>
                        <p className="text-[11px] text-muted-foreground">Item-level breakdown with quantities & dimensions</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <div className="w-6 h-6 rounded-lg bg-secondary/10 flex items-center justify-center shrink-0 mt-0.5">
                        <Shield className="w-3.5 h-3.5 text-secondary" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-primary leading-tight">RFI & Risk Reports</p>
                        <p className="text-[11px] text-muted-foreground">Auto-generated RFI log and risk mitigation</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <div className="w-6 h-6 rounded-lg bg-secondary/10 flex items-center justify-center shrink-0 mt-0.5">
                        <BarChart3 className="w-3.5 h-3.5 text-secondary" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-primary leading-tight">Project Intelligence</p>
                        <p className="text-[11px] text-muted-foreground">Complexity rating, coverage matrix & recommendations</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <div className="w-6 h-6 rounded-lg bg-secondary/10 flex items-center justify-center shrink-0 mt-0.5">
                        <Zap className="w-3.5 h-3.5 text-secondary" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-primary leading-tight">Priority Processing</p>
                        <p className="text-[11px] text-muted-foreground">Skip the queue with Fast Track or Elite plans</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 pt-2">
                    <Button
                      size="lg"
                      variant="secondary"
                      onClick={login}
                      className="group px-8 font-semibold shadow-md shadow-secondary/20"
                    >
                      <Lock className="w-4 h-4 mr-2" />
                      Create Free Account
                      <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </Button>
                    <span className="text-[11px] text-muted-foreground">
                      Free forever — 3 estimates/week included
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {isComplete && scopeData && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex justify-between pt-6 border-t border-border"
        >
          <Button variant="outline" size="lg" onClick={onBack}>
            <ArrowLeft className="mr-2 w-5 h-5" /> Back
          </Button>
          <div className="flex items-center gap-3">
            {!isAuthenticated && (
              <span className="text-xs text-muted-foreground hidden md:block">Continuing as guest (summary only)</span>
            )}
            <Button size="lg" variant="secondary" onClick={() => onNext(scopeData)} className="group px-8 font-semibold shadow-md shadow-secondary/20">
              {isAuthenticated ? "Confirm Parameters" : "Continue as Guest"} <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
