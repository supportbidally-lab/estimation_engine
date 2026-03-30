import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Button, Card, CardContent } from "@/components/ui";
import { ArrowRight, ArrowLeft, UploadCloud, FileText, X, AlertCircle, Sparkles, Building2, Home, Hotel } from "lucide-react";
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

export function Step2Upload({ initialArchFiles, initialSampleFiles, onNext, onBack, onUseSample }: Step2UploadProps) {
  const [archFiles, setArchFiles] = useState<FileData[]>(initialArchFiles);
  const [sampleFiles, setSampleFiles] = useState<FileData[]>(initialSampleFiles);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const processFiles = async (acceptedFiles: File[], setter: React.Dispatch<React.SetStateAction<FileData[]>>) => {
    setIsProcessing(true);
    try {
      const newFiles = await Promise.all(
        acceptedFiles.map(async (file) => ({
          name: file.name,
          type: file.type,
          data: await toBase64(file)
        }))
      );
      setter(prev => {
        const combined = [...prev, ...newFiles];
        return Array.from(new Map(combined.map(item => [item.name, item])).values());
      });
      setError(null);
    } catch (err) {
      setError("Error reading files. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const archDropzone = useDropzone({
    accept: { 'application/pdf': ['.pdf'], 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'] },
    onDrop: (files) => processFiles(files, setArchFiles)
  });

  const sampleDropzone = useDropzone({
    accept: { 'application/pdf': ['.pdf'], 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'] },
    onDrop: (files) => processFiles(files, setSampleFiles)
  });

  const handleNext = () => {
    if (archFiles.length === 0) {
      setError("Please upload at least one architectural drawing to continue.");
      return;
    }
    onNext(archFiles, sampleFiles);
  };

  const renderFileList = (files: FileData[], setter: React.Dispatch<React.SetStateAction<FileData[]>>) => {
    if (files.length === 0) return null;
    return (
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {files.map((f, i) => (
          <div key={i} className="flex items-center justify-between p-3 bg-cream rounded-lg border border-border group">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4 text-primary" />
              </div>
              <span className="text-sm font-medium truncate">{f.name}</span>
            </div>
            <button
              onClick={() => setter(prev => prev.filter(x => x.name !== f.name))}
              aria-label={`Remove file ${f.name}`}
              className="p-1.5 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-up">
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 border border-secondary/20 text-xs font-mono text-gold-dim tracking-wider uppercase">
          Step 2 of 5
        </div>
        <h2 className="text-3xl md:text-4xl font-display font-bold text-primary">Upload Your Architectural Drawings</h2>
        <p className="text-muted-foreground text-lg">Our AI will scan your PDFs &mdash; Floor Plans, RCPs, Elevations, Schedules &mdash; and build your scope.</p>
      </div>

      {error && (
        <div className="p-4 bg-destructive/5 border border-destructive/20 text-destructive rounded-xl flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="font-medium text-sm">{error}</p>
        </div>
      )}

      <div className="space-y-6">
        <Card className="border-border/60 shadow-lg shadow-primary/[0.03] overflow-hidden">
          <div className="h-1 w-full gold-gradient" />
          <CardContent className="p-6 pt-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                <FileText className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="text-base font-bold text-primary">Architectural Drawings</h3>
                <span className="text-[10px] font-mono uppercase tracking-wider text-destructive/70 font-bold">Required</span>
              </div>
            </div>

            <div
              {...archDropzone.getRootProps()}
              className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all duration-300 ${archDropzone.isDragActive ? 'border-secondary bg-secondary/5 scale-[1.01]' : 'border-border hover:border-secondary/50 hover:bg-cream'}`}
            >
              <input {...archDropzone.getInputProps()} />
              <div className="flex flex-col items-center gap-4">
                <div className="p-4 bg-white rounded-2xl shadow-sm border border-border">
                  <UploadCloud className="w-8 h-8 text-secondary" />
                </div>
                <div>
                  <p className="text-base font-bold text-primary">Drop Floor Plans, RCPs & Elevations Here</p>
                  <p className="text-sm text-muted-foreground mt-1.5">Or click to browse &mdash; PDF, JPG, PNG accepted</p>
                </div>
              </div>
            </div>
            {renderFileList(archFiles, setArchFiles)}
          </CardContent>
        </Card>

        <Card className="border-border/40">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center">
                <FileText className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground">Sample Past Shop Drawings</h3>
                <span className="text-[10px] font-mono uppercase tracking-wider text-secondary font-bold">Improves accuracy</span>
              </div>
            </div>

            <div
              {...sampleDropzone.getRootProps()}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-300 ${sampleDropzone.isDragActive ? 'border-secondary bg-secondary/5' : 'border-border hover:border-secondary/50 hover:bg-cream'}`}
            >
              <input {...sampleDropzone.getInputProps()} />
              <div className="flex flex-col items-center gap-2">
                <UploadCloud className="w-6 h-6 text-muted-foreground" />
                <p className="text-sm font-medium">Drop Previous Shop Drawings / CAD References</p>
                <p className="text-xs text-muted-foreground">AI uses these to detect your expected detailing level</p>
              </div>
            </div>
            {renderFileList(sampleFiles, setSampleFiles)}
          </CardContent>
        </Card>
      </div>

      {onUseSample && (
        <div className="space-y-5">
          <div className="flex items-center gap-4">
            <div className="flex-1 h-px bg-border" />
            <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary/10 border border-secondary/20">
              <Sparkles className="w-4 h-4 text-secondary" />
              <span className="text-xs font-mono text-gold-dim tracking-wider uppercase font-medium">Or try a sample project</span>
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
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onUseSample(sp); } }}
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
        <Button size="lg" variant="secondary" onClick={handleNext} disabled={isProcessing} className="group px-8 font-semibold shadow-md shadow-secondary/20">
          {isProcessing ? "Processing Files..." : "Analyse My Drawings"}
          {!isProcessing && <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />}
        </Button>
      </div>
    </div>
  );
}
