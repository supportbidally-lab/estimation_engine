import { useState, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import { DropboxPicker } from "@/components/dropbox/DropboxPicker";
import { motion, AnimatePresence } from "framer-motion";
import { Button, Card, CardContent } from "@/components/ui";
import {
  ArrowRight, ArrowLeft, UploadCloud, FileText, X, AlertCircle,
  Sparkles, Building2, Home, Hotel, CheckCircle2, Image,
  File, Loader2, Plus, Trash2, Shield, Zap, Clock, BarChart3,
  FileSpreadsheet, AlertTriangle, ClipboardList, Brain,
  TrendingUp, Lock,
} from "lucide-react";
import { toBase64 } from "@/lib/utils";
import type { FileData } from "@workspace/api-client-react";
import { sampleProjects, type SampleProject } from "@/lib/sample-projects";
import { SetupPromoBanner } from "./SetupPromoBanner";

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

const stagger = {
  container: { transition: { staggerChildren: 0.08 } },
  item: {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.25, 0.1, 0.25, 1] } },
  },
};

const deliverables = [
  { icon: ClipboardList, label: "Scope of Work", desc: "Complete millwork scope with inclusions, exclusions & quantities" },
  { icon: BarChart3, label: "Quantity Takeoff", desc: "Line-by-line takeoff with confidence scores & fabrication types" },
  { icon: AlertTriangle, label: "Risk Analysis", desc: "Proactive risk flags with mitigation strategies" },
  { icon: FileSpreadsheet, label: "Cost Estimate", desc: "Detailed hours breakdown with AWI grade adjustments" },
  { icon: Brain, label: "RFI Log", desc: "AI-generated RFIs directed to the right consultants" },
  { icon: TrendingUp, label: "Project Intel", desc: "Executive summary with aggregate scores & recommendations" },
];

function AnimatedCounter({ target, suffix = "" }: { target: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const duration = 1800;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(eased * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target]);
  return <span>{count.toLocaleString()}{suffix}</span>;
}

export function Step2Upload({ initialArchFiles, initialSampleFiles, onNext, onBack, onUseSample }: Step2UploadProps) {
  const [archFiles, setArchFiles] = useState<FileData[]>(initialArchFiles);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingCount, setProcessingCount] = useState(0);
  const [dragHighlight, setDragHighlight] = useState(false);
  const [showDeliverables, setShowDeliverables] = useState(false);
  const [showDropbox, setShowDropbox] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setShowDeliverables(true), 600);
    return () => clearTimeout(t);
  }, []);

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
  const hasFiles = archFiles.length > 0;

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={stagger.container}
      className="max-w-4xl mx-auto space-y-8"
    >
      <motion.div variants={stagger.item} className="text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 border border-secondary/20 text-xs font-mono text-gold-dim tracking-wider uppercase">
          Step 2 of 5
        </div>
        <h2 className="text-3xl md:text-4xl font-display font-bold text-primary">
          Upload. Analyse. <span className="text-secondary italic">Win More Bids.</span>
        </h2>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto leading-relaxed">
          Drop your architectural drawings and our AI will deliver a complete estimating package
          — scope, takeoff, RFIs, risk flags, and cost estimate — in minutes, not days.
        </p>
      </motion.div>

      <motion.div variants={stagger.item}>
        <SetupPromoBanner variant="compact" className="mb-6" />
      </motion.div>

      <motion.div variants={stagger.item} className="grid grid-cols-3 gap-4">
        {[
          { icon: Zap, value: 2400, suffix: "+", label: "Projects Analysed", color: "text-secondary" },
          { icon: Clock, value: 97, suffix: "%", label: "Faster Than Manual", color: "text-emerald-500" },
          { icon: Shield, value: 6, suffix: "", label: "Reports Delivered", color: "text-emerald-500" },
        ].map((stat, i) => (
          <div key={i} className="text-center p-4 rounded-xl bg-white/60 border border-border/50">
            <stat.icon className={`w-5 h-5 mx-auto mb-2 ${stat.color}`} />
            <p className="text-2xl font-display font-bold text-primary animate-count-pulse">
              <AnimatedCounter target={stat.value} suffix={stat.suffix} />
            </p>
            <p className="text-[11px] text-muted-foreground font-medium mt-0.5">{stat.label}</p>
          </div>
        ))}
      </motion.div>

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -10, height: 0 }}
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

      <motion.div variants={stagger.item} className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowDropbox(true)}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium text-primary bg-white border border-border hover:border-secondary/50 hover:bg-secondary/5 transition-colors"
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true"><path d="M6 2 0 6l6 4 6-4-6-4Zm12 0-6 4 6 4 6-4-6-4ZM0 14l6 4 6-4-6-4-6 4Zm18-4-6 4 6 4 6-4-6-4ZM6 19l6 4 6-4-6-4-6 4Z"/></svg>
          Import from Dropbox
        </button>
      </motion.div>

      {showDropbox && (
        <DropboxPicker
          onClose={() => setShowDropbox(false)}
          accept={/\.(pdf|png|jpe?g|webp|tiff?|bmp)$/i}
          onImported={(files) => {
            setArchFiles(prev => {
              const combined = [...prev, ...files];
              return Array.from(new Map(combined.map(item => [item.name, item])).values());
            });
            setError(null);
          }}
        />
      )}

      <motion.div variants={stagger.item}>
        <div
          {...dropzone.getRootProps()}
          className={`relative rounded-2xl border-2 border-dashed transition-all duration-500 cursor-pointer overflow-hidden group ${
            dragHighlight || dropzone.isDragActive
              ? "border-secondary bg-secondary/[0.04] scale-[1.008] shadow-2xl shadow-secondary/15"
              : hasFiles
                ? "border-secondary/30 bg-white hover:border-secondary/50 hover:shadow-lg hover:shadow-secondary/5"
                : "border-border hover:border-secondary/40 hover:bg-cream/50 animate-border-glow"
          }`}
        >
          <input {...dropzone.getInputProps()} />

          {!hasFiles ? (
            <div className="py-14 md:py-18 px-8 relative">
              <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-6 left-[15%] w-8 h-10 rounded border-2 border-primary/[0.06] rotate-[-8deg] animate-float" />
                <div className="absolute top-10 right-[18%] w-7 h-9 rounded border-2 border-secondary/[0.08] rotate-[12deg] animate-float-delay" />
                <div className="absolute bottom-8 left-[22%] w-6 h-8 rounded border-2 border-primary/[0.05] rotate-[5deg] animate-float-delay-2" />
                <div className="absolute bottom-12 right-[25%] w-8 h-6 rounded border-2 border-secondary/[0.06] rotate-[-3deg] animate-float" />
              </div>

              <div className="flex flex-col items-center gap-6 max-w-lg mx-auto text-center relative z-10">
                <div className="relative">
                  <motion.div
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                    className={`w-24 h-24 rounded-3xl flex items-center justify-center transition-all duration-500 ${
                      dragHighlight || dropzone.isDragActive
                        ? "bg-secondary/15 scale-110"
                        : "bg-gradient-to-br from-primary/10 via-secondary/5 to-primary/10 group-hover:scale-105"
                    }`}
                  >
                    <UploadCloud className={`w-11 h-11 transition-all duration-500 ${
                      dragHighlight || dropzone.isDragActive
                        ? "text-secondary scale-110"
                        : "text-primary/50 group-hover:text-secondary group-hover:scale-105"
                    }`} />

                    <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none">
                      <div className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-secondary/30 to-transparent animate-scan-line" />
                    </div>
                  </motion.div>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.3, type: "spring", stiffness: 300 }}
                    className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-full bg-secondary/20 border-2 border-white flex items-center justify-center"
                  >
                    <Plus className="w-4 h-4 text-secondary" />
                  </motion.div>
                </div>

                <div className="space-y-2">
                  <p className="text-xl font-display font-bold text-primary">
                    {dragHighlight || dropzone.isDragActive
                      ? "Release to upload"
                      : "Drop your drawings here"}
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    or <span className="text-secondary font-semibold underline underline-offset-2 decoration-secondary/40 cursor-pointer hover:decoration-secondary transition-colors">browse files</span> from your computer
                  </p>
                </div>

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  className="flex flex-wrap items-center justify-center gap-2"
                >
                  {["PDF", "JPG", "PNG", "TIFF", "WebP", "BMP"].map((fmt, i) => (
                    <motion.span
                      key={fmt}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.6 + i * 0.06 }}
                      className="px-3 py-1.5 rounded-lg bg-white border border-border/60 text-[10px] font-mono text-muted-foreground tracking-wider uppercase shadow-sm hover:border-secondary/30 hover:text-secondary transition-colors"
                    >
                      {fmt}
                    </motion.span>
                  ))}
                </motion.div>

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.9 }}
                  className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[11px] text-muted-foreground/50 mt-1"
                >
                  {["Floor Plans", "RCPs", "Elevations", "Schedules", "Details", "Sections"].map((t, i) => (
                    <span key={t} className="flex items-center gap-2">
                      {i > 0 && <span className="w-1 h-1 rounded-full bg-muted-foreground/20" />}
                      {t}
                    </span>
                  ))}
                </motion.div>
              </div>
            </div>
          ) : (
            <div className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 400 }}
                    className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center"
                  >
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  </motion.div>
                  <div>
                    <p className="text-sm font-bold text-primary">
                      {archFiles.length} file{archFiles.length !== 1 ? "s" : ""} ready for analysis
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
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/10 text-xs text-secondary font-medium cursor-pointer hover:bg-secondary/15 transition-colors">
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
                      layout
                      initial={{ opacity: 0, scale: 0.9, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, y: -10 }}
                      transition={{ duration: 0.25, delay: i * 0.04 }}
                      className="flex items-center gap-3 p-3 rounded-xl bg-cream/80 border border-border/60 group/file hover:border-secondary/30 hover:shadow-sm transition-all"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="w-9 h-9 rounded-lg bg-white border border-border/50 flex items-center justify-center shrink-0 text-primary/60 group-hover/file:text-secondary transition-colors">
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
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 bg-white/85 backdrop-blur-sm flex items-center justify-center z-10"
            >
              <motion.div
                initial={{ scale: 0.9, y: 10 }}
                animate={{ scale: 1, y: 0 }}
                className="flex flex-col items-center gap-3"
              >
                <div className="relative w-14 h-14 flex items-center justify-center">
                  <Loader2 className="w-10 h-10 animate-spin text-secondary" />
                  <div className="absolute inset-0 rounded-full border-2 border-secondary/10 animate-gold-pulse" />
                </div>
                <span className="text-sm font-semibold text-primary">
                  Reading {processingCount} file{processingCount !== 1 ? "s" : ""}...
                </span>
                <span className="text-xs text-muted-foreground">Preparing for AI analysis</span>
              </motion.div>
            </motion.div>
          )}
        </div>
      </motion.div>

      <AnimatePresence>
        {hasFiles && (
          <motion.div
            initial={{ opacity: 0, y: 15, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: 15, height: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="rounded-2xl overflow-hidden border border-secondary/20 bg-gradient-to-r from-secondary/[0.03] via-white to-secondary/[0.03]">
              <div className="p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-xl gold-gradient flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-primary">Your AI analysis will include all 6 deliverables</p>
                    <p className="text-[11px] text-muted-foreground">Every page will be scanned and cross-referenced</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {deliverables.map((d, i) => (
                    <motion.div
                      key={d.label}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 + i * 0.08 }}
                      className="flex items-start gap-2.5 p-3 rounded-xl bg-white/80 border border-border/40 hover:border-secondary/25 hover:shadow-sm transition-all group/del"
                    >
                      <div className="w-7 h-7 rounded-lg bg-primary/[0.06] flex items-center justify-center shrink-0 group-hover/del:bg-secondary/10 transition-colors">
                        <d.icon className="w-3.5 h-3.5 text-primary/50 group-hover/del:text-secondary transition-colors" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-primary leading-tight">{d.label}</p>
                        <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">{d.desc}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
              <div className="px-5 py-3 bg-primary/[0.02] border-t border-border/30 flex items-center justify-between">
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Your files are encrypted and never shared</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Results ready in under 5 minutes</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {showDeliverables && !hasFiles && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="space-y-4"
        >
          <div className="text-center">
            <p className="text-sm font-bold text-primary">
              Upload any architectural drawing and receive all 6 deliverables
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              What a senior estimator does in days, our AI delivers in minutes
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {deliverables.map((d, i) => (
              <motion.div
                key={d.label}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.1 }}
                className="flex items-start gap-2.5 p-3 rounded-xl bg-white/50 border border-border/40 group/del"
              >
                <div className="w-7 h-7 rounded-lg bg-primary/[0.06] flex items-center justify-center shrink-0">
                  <d.icon className="w-3.5 h-3.5 text-primary/40" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-primary/80 leading-tight">{d.label}</p>
                  <p className="text-[10px] text-muted-foreground/70 leading-snug mt-0.5">{d.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {onUseSample && !hasFiles && (
        <motion.div variants={stagger.item} className="space-y-5">
          <div className="flex items-center gap-4">
            <div className="flex-1 h-px bg-border" />
            <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-muted/50 border border-border/60">
              <Sparkles className="w-3.5 h-3.5 text-secondary" />
              <span className="text-[11px] font-mono text-muted-foreground tracking-wider uppercase font-medium">No drawings? Try a sample</span>
            </div>
            <div className="flex-1 h-px bg-border" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {sampleProjects.map((sp, i) => (
              <motion.div
                key={sp.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.1 }}
              >
                <Card
                  role="button"
                  tabIndex={0}
                  aria-label={`Try sample project: ${sp.label}`}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onUseSample(sp); } }}
                  className="card-hover cursor-pointer group border-border/60 overflow-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none h-full"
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
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      <motion.div variants={stagger.item} className="flex items-center justify-between pt-6 border-t border-border">
        <Button variant="outline" size="lg" onClick={onBack}>
          <ArrowLeft className="mr-2 w-5 h-5" /> Back
        </Button>

        <div className="flex items-center gap-4">
          {!hasFiles && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.2 }}
              className="text-xs text-muted-foreground hidden md:block"
            >
              Free analysis — no credit card required
            </motion.p>
          )}
          <Button
            size="lg"
            variant="secondary"
            onClick={handleNext}
            disabled={isProcessing || !hasFiles}
            className={`group px-8 font-semibold shadow-md shadow-secondary/20 transition-all duration-300 ${
              hasFiles ? "animate-gold-pulse" : ""
            }`}
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Processing...
              </>
            ) : (
              <>
                {hasFiles ? "Start AI Analysis" : "Upload to Continue"}
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
