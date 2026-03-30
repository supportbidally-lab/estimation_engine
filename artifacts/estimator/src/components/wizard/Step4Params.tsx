import { useState, useEffect } from "react";
import { Button, Card, CardContent, Label, Textarea } from "@/components/ui";
import { ArrowRight, ArrowLeft, Info } from "lucide-react";
import type { EstimateParams, ScopeData } from "@workspace/api-client-react";

interface Step4ParamsProps {
  initialParams: EstimateParams;
  scopeData: ScopeData | null;
  onNext: (params: EstimateParams, notes: string) => void;
  onBack: () => void;
}

export function Step4Params({ initialParams, scopeData, onNext, onBack }: Step4ParamsProps) {
  const [params, setParams] = useState<EstimateParams>(initialParams);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (scopeData?.detailingLevel) {
      const dl = scopeData.detailingLevel.toLowerCase();
      if (dl === 'basic') setParams(p => ({ ...p, detailMult: 1.0 }));
      else if (dl === 'premium') setParams(p => ({ ...p, detailMult: 1.8 }));
      else setParams(p => ({ ...p, detailMult: 1.35 }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const detailOptions = [
    { label: "Basic", desc: "Simple lines, residential / economy", mult: 1.0 },
    { label: "Standard", desc: "AWI Custom. Hardware callouts", mult: 1.35 },
    { label: "Premium", desc: "AWI Premium. CNC-ready", mult: 1.8 }
  ];

  const schedOptions = [
    { label: "Urgent", desc: "< 1 week", mult: 1.2 },
    { label: "Standard", desc: "2–4 weeks", mult: 1.0 },
    { label: "Flexible", desc: "1–2 months", mult: 0.95 },
    { label: "Planning", desc: "3+ months", mult: 0.9 }
  ];

  const awiOptions = [
    { label: "Economy", mult: 0.85 },
    { label: "Custom", mult: 1.0 },
    { label: "Premium", mult: 1.25 },
    { label: "Not Sure", mult: 1.0 }
  ];

  const swOptions = ["AutoCAD", "Cabinet Vision", "Microvellum", "SolidWorks", "No Preference"];

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-display font-bold text-primary">Confirm Project Parameters</h2>
        <p className="text-muted-foreground text-lg">These multiply the AI-extracted hours to finalize your estimate.</p>
      </div>

      <div className="space-y-6">
        <Card>
          <CardContent className="p-6">
            <div className="mb-4">
              <h3 className="text-lg font-bold text-primary mb-2">Detailing Level</h3>
              {scopeData?.detailingLevel && (
                <div className="flex items-start gap-2 bg-primary/5 p-3 rounded-lg border border-primary/10 mb-4">
                  <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <p className="text-sm text-primary">
                    <strong>AI Detected: {scopeData.detailingLevel} detailing</strong> — {scopeData.detailingReason}. Adjust below if needed.
                  </p>
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {detailOptions.map(opt => {
                const isActive = params.detailMult === opt.mult;
                return (
                  <button
                    key={opt.label}
                    onClick={() => setParams(p => ({ ...p, detailMult: opt.mult }))}
                    className={`p-4 rounded-xl text-left border-2 transition-all ${isActive ? 'border-primary bg-primary text-white shadow-lg shadow-primary/20' : 'border-border bg-white hover:border-primary/50 text-foreground'}`}
                  >
                    <div className="font-bold mb-1">{opt.label}</div>
                    <div className={`text-xs mb-3 ${isActive ? 'text-white/70' : 'text-muted-foreground'}`}>{opt.desc}</div>
                    <div className={`inline-block px-2 py-1 rounded text-xs font-mono font-bold ${isActive ? 'bg-secondary text-primary' : 'bg-muted text-muted-foreground'}`}>
                      ×{opt.mult.toFixed(2)} hrs
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-bold text-primary mb-4">Project Urgency</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {schedOptions.map(opt => {
                const isActive = params.schedMult === opt.mult;
                return (
                  <button
                    key={opt.label}
                    onClick={() => setParams(p => ({ ...p, schedMult: opt.mult }))}
                    className={`p-3 rounded-xl text-center border-2 transition-all ${isActive ? 'border-secondary bg-secondary/10 shadow-sm' : 'border-border bg-white hover:border-secondary/50'}`}
                  >
                    <div className={`font-bold ${isActive ? 'text-primary' : 'text-foreground'}`}>{opt.label}</div>
                    <div className="text-xs text-muted-foreground mt-1">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-bold text-primary mb-4">AWI Grade</h3>
              <div className="grid grid-cols-2 gap-3">
                {awiOptions.map(opt => {
                  const isActive = params.awiGrade === opt.label || (opt.label === 'Custom' && !params.awiGrade);
                  return (
                    <button
                      key={opt.label}
                      onClick={() => setParams(p => ({ ...p, awiGrade: opt.label, awiMult: opt.mult }))}
                      className={`p-3 rounded-lg text-center border-2 transition-all ${isActive ? 'border-primary bg-primary text-white' : 'border-border bg-white hover:border-primary/30'}`}
                    >
                      <div className="font-medium text-sm">{opt.label}</div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-bold text-primary mb-4">Software Preference</h3>
              <div className="flex flex-wrap gap-2">
                {swOptions.map(opt => {
                  const isActive = params.software === opt || (opt === 'AutoCAD' && !params.software);
                  return (
                    <button
                      key={opt}
                      onClick={() => setParams(p => ({ ...p, software: opt }))}
                      className={`px-4 py-2 rounded-lg text-sm font-medium border-2 transition-all ${isActive ? 'border-secondary bg-secondary text-primary' : 'border-border bg-white hover:border-secondary/50 text-foreground'}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardContent className="p-6">
            <Label htmlFor="notes" className="text-base text-primary mb-2 block">Additional Notes</Label>
            <Textarea 
              id="notes" 
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Special requirements, coordination needs, AWI QCP, existing CAD available, phasing..." 
              className="h-24"
            />
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-between pt-6 border-t border-border">
        <Button variant="outline" size="lg" onClick={onBack}>
          <ArrowLeft className="mr-2 w-5 h-5" /> Back
        </Button>
        <Button size="lg" variant="secondary" onClick={() => onNext(params, notes)}>
          Generate Reports <ArrowRight className="ml-2 w-5 h-5" />
        </Button>
      </div>
    </div>
  );
}
