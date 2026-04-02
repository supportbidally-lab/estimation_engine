import { useState } from "react";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { Button, Card, CardContent } from "@/components/ui";
import {
  ArrowRight, ArrowLeft, UploadCloud, FileText, X, AlertCircle,
  Sparkles, Building2, Home, Hotel, CheckCircle2, Image,
  File, Loader2, Plus, Trash2,
} from "lucide-react";
import { toBase64 } from "@/lib/utils";
import type { FileData } from "@workspace/api-client-react";
import { sampleProjects, type SampleProject } from "@/lib/sample-projects";

interface Step2UploadProps {
  initialArchFiles: FileData[];
  initialSampleFiles: FileData[];
  onNext: (archFiles: FileData[], sampleFiles: FileData[]) => void;
  onBack: () => void;
  onUseSample?: (sample: SampleProject) => void;
}

const sampleIcons: Record<string, React.ReactNode> = {
  "k12-school": <Building2 className="w-5 h-5" />,
  "boutique-hotel": <Hotel className="w-5 h-5" />,
  "residential-reno": <Home className="w-5 h-5" />,
};

function getFileIcon(name: string) {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "pdf") return <FileText className="w-4 h-4" />;
  if (["jpg", "jpeg", "png", "webp", "tiff", "tif", "bmp"].includes(ext || ""))
    return <Image className="w-4 h-4" />;
  return <File className="w-4 h-4" />;
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function Step2Upload({ initialArchFiles, initialSampleFiles, onNext, onBack, onUseSample }: Step2UploadProps) {
  const [archFiles, setArchFiles] = useState<FileData[]>(initialArchFiles);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingCount, setProcessingCount] = useState(0);
  const [dragHighlight, setDragHighlight] = useState(false);

  const processFiles = async (acceptedFiles: globalThis.File[]) => {
    setIsProcessing(true);
    setProcessingCount(acceptedFiles.length);
    try {
      const newFiles = await Promise.all(
        acceptedFiles.map(async (file) => ({
          name: file.name,
          type: file.type,
          size: file.size,
          data: await toBase64(file),
        }))
      );
      setArchFiles(prev => {
        const combined = [...prev, ...newFiles];
        return Array.from(new Map(combined.map(item => [item.name, item])).values());
      });
      setError(null);
    } catch {
      setError("Error reading files. Please try again.");
    } finally {
      setIsProcessing(false);
      setProcessingCount(0);
    }
  };

  const dropzone = useDropzone({
    accept: {
      "application/pdf": [".pdf"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
      "image/tiff": [".tiff", ".tif"],
      "image/bmp": [".bmp"],
    },
    onDrop: (files) => { setDragHighlight(false); processFiles(files); },
    onDragEnter: () => setDragHighlight(true),
    onDragLeave: () => setDragHighlight(false),
    noClick: false,
  });

  const handleNext = () => {
    if (archFiles.length === 0) {
      setError("Please upload at least one architectural drawing to continue.");
      return;
    }
    onNext(archFiles, initialSampleFiles);
  };

  const removeFile = (name: string) => {
    setArchFiles(prev => prev.filter(x => x.name !== name));
  };

  const clearAll = () => setArchFiles([]);

  const totalSize = archFiles.reduce((sum, f) => sum + ((f as any).size || 0), 0);

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-up">
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 border border-secondary/20 text-xs font-mono text-gold-dim tracking-wider uppercase">
          Step 2 of 5
        </div>
        <h2 className="text-3xl md:text-4xl font-display font-bold text-primary">
          Upload Your Drawings
        </h2>
        <p className="text-muted-foreground text-lg max-w-xl mx-auto">
          Drop your architectural plans below — our AI reads every page and builds your scope automatically.
        </p>
      </div>

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4 bg-destructive/5 border border-destructive/20 text-destructive rounded-xl flex items-center gap-3"
          >
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p className="font-medium text-sm">{error}</p>
            <button onClick={() => setError(null)} className="ml-auto p-1 hover:bg-destructive/10 rounded-md">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div
        {...dropzone.getRootProps()}
        className={`relative rounded-2xl border-2 border-dashed transition-all duration-300 cursor-pointer overflow-hidden group ${
          dragHighlight || dropzone.isDragActive
            ? "border-secondary bg-secondary/[0.04] scale-[1.005] shadow-xl shadow-secondary/10"
            : archFiles.length > 0
              ? "border-secondary/30 bg-white hover:border-secondary/50"
              : "border-border hover:border-secondary/40 hover:bg-cream/50"
        }`}
      >
        <input {...dropzone.getInputProps()} />

        {archFiles.length === 0 ? (
          <div className="py-16 md:py-20 px-8">
            <div className="flex flex-col items-center gap-6 max-w-md mx-auto text-center">
              <div className="relative">
                <div className={`w-20 h-20 rounded-3xl flex items-center justify-center transition-all duration-300 ${
                  dragHighlight || dropzone.isDragActive
                    ? "bg-secondary/15 scale-110"
                    : "bg-gradient-to-br from-primary/10 to-secondary/10 group-hover:scale-105"
                }`}>
                  <UploadCloud className={`w-9 h-9 transition-colors duration-300 ${
                    dragHighlight || dropzone.isDragActive ? "text-secondary" : "text-primary/60 group-hover:text-secondary"
                  }`} />
                </div>
                <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-secondary/20 flex items-center justify-center">
                  <Plus className="w-4 h-4 text-secondary" />
                </div>
              </div>

              <div>
                <p className="text-lg font-display font-bold text-primary">
                  {dragHighlight || dropzone.isDragActive ? "Drop your files here" : "Drag & drop your drawings"}
                </p>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                  or <span className="text-secondary font-semibold underline underline-offset-2 decoration-secondary/40">browse files</span> from your computer
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
                {["PDF", "JPG", "PNG", "TIFF", "WebP", "BMP"].map(fmt => (
                  <span key={fmt} className="px-2.5 py-1 rounded-md bg-muted/60 border border-border/50 text-[10px] font-mono text-muted-foreground tracking-wider uppercase">
                    {fmt}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-6 text-[11px] text-muted-foreground/60 mt-2">
                <span>Floor Plans</span>
                <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
                <span>RCPs</span>
                <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
                <span>Elevations</span>
                <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
                <span>Schedules</span>
                <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
                <span>Details</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-secondary/10 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-secondary" />
                </div>
                <div>
                  <p className="text-sm font-bold text-primary">
                    {archFiles.length} file{archFiles.length !== 1 ? "s" : ""} ready
                  </p>
                  {totalSize > 0 && (
                    <p className="text-[11px] text-muted-foreground">{formatSize(totalSize)} total</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => { e.stopPropagation(); clearAll(); }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear all
                </button>
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/10 text-xs text-secondary font-medium">
                  <Plus className="w-3.5 h-3.5" />
                  Add more
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <AnimatePresence mode="popLayout">
                {archFiles.map((f, i) => (
                  <motion.div
                    key={f.name}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95, height: 0 }}
                    transition={{ duration: 0.2, delay: i * 0.03 }}
                    className="flex items-center gap-3 p-3 rounded-xl bg-cream/80 border border-border/60 group/file hover:border-secondary/30 transition-colors"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="w-9 h-9 rounded-lg bg-white border border-border/50 flex items-center justify-center shrink-0 text-primary/60">
                      {getFileIcon(f.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-primary truncate leading-tight">{f.name}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5 font-mono">
                        {f.name.split(".").pop()?.toUpperCase()}
                        {(f as any).size ? ` · ${formatSize((f as any).size)}` : ""}
                      </p>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); removeFile(f.name); }}
                      aria-label={`Remove ${f.name}`}
                      className="p-1.5 rounded-lg opacity-0 group-hover/file:opacity-100 hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}

        {isProcessing && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-10">
            <div className="flex items-center gap-3 px-6 py-3 rounded-full bg-white shadow-lg border">
              <Loader2 className="w-5 h-5 animate-spin text-secondary" />
              <span className="text-sm font-semibold text-primary">
                Processing {processingCount} file{processingCount !== 1 ? "s" : ""}...
              </span>
            </div>
          </div>
        )}
      </div>

      {archFiles.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 p-4 rounded-xl bg-secondary/[0.05] border border-secondary/15"
        >
          <Sparkles className="w-5 h-5 text-secondary shrink-0" />
          <p className="text-sm text-muted-foreground">
            <strong className="text-primary">Ready to analyse.</strong> Our AI will scan every page — floor plans, reflected ceiling plans, elevations, schedules, and detail sheets — and extract your complete millwork scope.
          </p>
        </motion.div>
      )}

      {onUseSample && archFiles.length === 0 && (
        <div className="space-y-5">
          <div className="flex items-center gap-4">
            <div className="flex-1 h-px bg-border" />
            <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-muted/50 border border-border/60">
              <Sparkles className="w-3.5 h-3.5 text-secondary" />
              <span className="text-[11px] font-mono text-muted-foreground tracking-wider uppercase font-medium">Or try a sample project</span>
            </div>
            <div className="flex-1 h-px bg-border" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {sampleProjects.map((sp) => (
              <Card
                key={sp.id}
                role="button"
                tabIndex={0}
                aria-label={`Try sample project: ${sp.label}`}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onUseSample(sp); } }}
                className="card-hover cursor-pointer group border-border/60 overflow-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                onClick={() => onUseSample(sp)}
              >
                <div className="h-0.5 w-full bg-border group-hover:gold-gradient transition-all" />
                <CardContent className="p-5 pt-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-md bg-primary/8 flex items-center justify-center text-primary/70 group-hover:text-secondary transition-colors">
                        {sampleIcons[sp.id] || <Building2 className="w-4 h-4" />}
                      </div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground font-bold">
                        {sp.tag}
                      </span>
                    </div>
                    <span className="text-[10px] text-muted-foreground font-mono">{sp.scope.totalItems} items</span>
                  </div>
                  <h4 className="font-display font-bold text-primary text-sm leading-snug group-hover:text-secondary transition-colors">{sp.label}</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">{sp.description}</p>
                  <div className="flex items-center justify-between pt-3 border-t border-border">
                    <span className="text-[11px] text-muted-foreground font-mono">{sp.scope.totalBaseHours} base hrs</span>
                    <span className="text-[11px] font-semibold text-secondary group-hover:underline">Try this project &rarr;</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-between pt-6 border-t border-border">
        <Button variant="outline" size="lg" onClick={onBack}>
          <ArrowLeft className="mr-2 w-5 h-5" /> Back
        </Button>
        <Button
          size="lg"
          variant="secondary"
          onClick={handleNext}
          disabled={isProcessing || archFiles.length === 0}
          className="group px-8 font-semibold shadow-md shadow-secondary/20"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
              Processing...
            </>
          ) : (
            <>
              Analyse My Drawings
              <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
