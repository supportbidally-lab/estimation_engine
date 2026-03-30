import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Button, Card, CardContent } from "@/components/ui";
import { ArrowRight, ArrowLeft, UploadCloud, FileText, X, AlertCircle, Sparkles } from "lucide-react";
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
        // simple dedup by name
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
          <div key={i} className="flex items-center justify-between p-3 bg-muted rounded-lg border border-border">
            <div className="flex items-center gap-3 overflow-hidden">
              <FileText className="w-5 h-5 text-primary shrink-0" />
              <span className="text-sm font-medium truncate">{f.name}</span>
            </div>
            <button 
              onClick={() => setter(prev => prev.filter(x => x.name !== f.name))}
              className="p-1 hover:bg-white rounded text-muted-foreground hover:text-destructive transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-display font-bold text-primary">Upload Your Architectural Drawings</h2>
        <p className="text-muted-foreground text-lg">Our AI will scan your PDFs — Floor Plans, RCPs, Elevations, Schedules — and build your scope.</p>
      </div>

      {error && (
        <div className="p-4 bg-destructive/10 border-l-4 border-destructive text-destructive-foreground rounded-r-lg flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-destructive" />
          <p className="font-medium text-destructive">{error}</p>
        </div>
      )}

      <div className="space-y-6">
        <Card className="border-primary/20">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-primary/10 p-2 rounded-lg"><FileText className="w-5 h-5 text-primary" /></div>
              <h3 className="text-lg font-bold text-primary">Architectural Drawings <span className="ml-2 text-xs font-mono px-2 py-1 bg-destructive/10 text-destructive rounded-full">REQUIRED</span></h3>
            </div>
            
            <div 
              {...archDropzone.getRootProps()} 
              className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors duration-200 ${archDropzone.isDragActive ? 'border-secondary bg-secondary/5' : 'border-border hover:border-primary hover:bg-muted'}`}
            >
              <input {...archDropzone.getInputProps()} />
              <div className="flex flex-col items-center gap-3">
                <div className="p-4 bg-white rounded-full shadow-sm">
                  <UploadCloud className="w-8 h-8 text-secondary" />
                </div>
                <div>
                  <p className="text-base font-bold text-primary">Drop Floor Plans, RCPs & Elevations Here</p>
                  <p className="text-sm text-muted-foreground mt-1">Or click to browse (PDF, JPG, PNG)</p>
                </div>
              </div>
            </div>
            {renderFileList(archFiles, setArchFiles)}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-muted p-2 rounded-lg"><FileText className="w-5 h-5 text-muted-foreground" /></div>
              <h3 className="text-lg font-bold text-foreground">Sample Past Shop Drawings <span className="ml-2 text-xs font-mono px-2 py-1 bg-secondary/20 text-secondary-foreground rounded-full">IMPROVES ACCURACY</span></h3>
            </div>
            
            <div 
              {...sampleDropzone.getRootProps()} 
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors duration-200 ${sampleDropzone.isDragActive ? 'border-secondary bg-secondary/5' : 'border-border hover:border-primary hover:bg-muted'}`}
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
        <div className="space-y-4 pt-6 border-t border-border">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-secondary" />
            <h3 className="text-lg font-display font-bold text-primary">Or Try a Sample Project</h3>
            <span className="text-xs text-muted-foreground">No upload needed — skip straight to reports</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {sampleProjects.map((sp) => (
              <Card
                key={sp.id}
                className="hover:border-secondary hover:shadow-md transition-all cursor-pointer group"
                onClick={() => onUseSample(sp)}
              >
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-secondary/20 text-secondary-foreground font-bold">
                      {sp.tag}
                    </span>
                    <span className="text-xs text-muted-foreground font-mono">{sp.scope.totalItems} items</span>
                  </div>
                  <h4 className="font-bold text-primary text-sm leading-tight group-hover:text-secondary transition-colors">{sp.label}</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">{sp.description}</p>
                  <div className="flex items-center justify-between pt-2 border-t border-border">
                    <span className="text-xs text-muted-foreground">{sp.scope.totalBaseHours} base hrs</span>
                    <span className="text-xs font-medium text-secondary group-hover:underline">Try this project →</span>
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
        <Button size="lg" variant="secondary" onClick={handleNext} disabled={isProcessing}>
          {isProcessing ? "Processing Files..." : "Analyse My Drawings"}
          {!isProcessing && <ArrowRight className="ml-2 w-5 h-5" />}
        </Button>
      </div>
    </div>
  );
}
