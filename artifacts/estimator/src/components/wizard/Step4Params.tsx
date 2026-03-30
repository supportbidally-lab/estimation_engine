import { useState, useEffect } from "react";
import { Button, Card, CardContent, Label, Textarea } from "@/components/ui";
import { ArrowRight, ArrowLeft, Info, Zap, Clock, Award, Monitor } from "lucide-react";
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
    { label: "Standard", desc: "2\u20134 weeks", mult: 1.0 },
    { label: "Flexible", desc: "1\u20132 months", mult: 0.95 },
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
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-up">
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 border border-secondary/20 text-xs font-mono text-gold-dim tracking-wider uppercase">
          Step 4 of 5
        </div>
        <h2 className="text-3xl md:text-4xl font-display font-bold text-primary">Confirm Project Parameters</h2>
        <p className="text-muted-foreground text-lg">These multiply the AI-extracted hours to finalize your estimate.</p>
      </div>

      <div className="space-y-6">
        <Card className="border-border/60 shadow-lg shadow-primary/[0.03] overflow-hidden">
          <div className="h-1 w-full gold-gradient" />
          <CardContent className="p-6 pt-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                <Zap className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="text-base font-bold text-primary">Detailing Level</h3>
                <p className="text-xs text-muted-foreground">Controls the complexity multiplier for drafting hours</p>
              </div>
            </div>
            {scopeData?.detailingLevel && (
              <div className="flex items-start gap-3 bg-secondary/5 p-4 rounded-xl border border-secondary/15 mb-5">
                <Info className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
                <p className="text-sm text-primary/80">
                  <strong className="text-primary">AI Detected: {scopeData.detailingLevel}</strong>
                  {scopeData.detailingReason && <> &mdash; {scopeData.detailingReason}</>}. Adjust below if needed.
                </p>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {detailOptions.map(opt => {
                const isActive = params.detailMult === opt.mult;
                return (
                  <button
                    key={opt.label}
                    onClick={() => setParams(p => ({ ...p, detailMult: opt.mult }))}
                    className={`p-5 rounded-xl text-left border-2 transition-all duration-300 ${isActive ? 'border-primary navy-gradient text-white shadow-lg shadow-primary/15 scale-[1.02]' : 'border-border bg-white hover:border-primary/30 text-foreground hover:shadow-md'}`}
                  >
                    <div className="font-display font-bold text-base mb-1">{opt.label}</div>
                    <div className={`text-xs mb-4 ${isActive ? 'text-white/60' : 'text-muted-foreground'}`}>{opt.desc}</div>
                    <div className={`inline-block px-2.5 py-1 rounded-md text-xs font-mono font-bold ${isActive ? 'gold-gradient text-primary' : 'bg-muted text-muted-foreground'}`}>
                      &times;{opt.mult.toFixed(2)} hrs
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-lg bg-secondary/10 flex items-center justify-center">
                <Clock className="w-5 h-5 text-secondary" />
              </div>
              <div>
                <h3 className="text-base font-bold text-primary">Project Urgency</h3>
                <p className="text-xs text-muted-foreground">Faster timelines require premium scheduling</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {schedOptions.map(opt => {
                const isActive = params.schedMult === opt.mult;
                return (
                  <button
                    key={opt.label}
                    onClick={() => setParams(p => ({ ...p, schedMult: opt.mult }))}
                    className={`p-4 rounded-xl text-center border-2 transition-all duration-300 ${isActive ? 'border-secondary bg-secondary/8 shadow-sm scale-[1.02]' : 'border-border bg-white hover:border-secondary/40'}`}
                  >
                    <div className={`font-bold text-sm ${isActive ? 'text-primary' : 'text-foreground'}`}>{opt.label}</div>
                    <div className="text-[11px] text-muted-foreground mt-1 font-mono">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-border/60 overflow-hidden">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Award className="w-5 h-5 text-primary" />
                </div>
                <h3 className="text-base font-bold text-primary">AWI Grade</h3>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {awiOptions.map(opt => {
                  const isActive = params.awiGrade === opt.label || (opt.label === 'Custom' && !params.awiGrade);
                  return (
                    <button
                      key={opt.label}
                      onClick={() => setParams(p => ({ ...p, awiGrade: opt.label, awiMult: opt.mult }))}
                      className={`p-3.5 rounded-xl text-center border-2 transition-all duration-300 ${isActive ? 'border-primary navy-gradient text-white shadow-md' : 'border-border bg-white hover:border-primary/30'}`}
                    >
                      <div className="font-semibold text-sm">{opt.label}</div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/60 overflow-hidden">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-lg bg-secondary/10 flex items-center justify-center">
                  <Monitor className="w-5 h-5 text-secondary" />
                </div>
                <h3 className="text-base font-bold text-primary">Software Preference</h3>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {swOptions.map(opt => {
                  const isActive = params.software === opt || (opt === 'AutoCAD' && !params.software);
                  return (
                    <button
                      key={opt}
                      onClick={() => setParams(p => ({ ...p, software: opt }))}
                      className={`px-4 py-2.5 rounded-xl text-sm font-medium border-2 transition-all duration-300 ${isActive ? 'border-secondary gold-gradient text-primary shadow-sm font-bold' : 'border-border bg-white hover:border-secondary/40 text-foreground'}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="border-border/60 overflow-hidden">
          <CardContent className="p-6">
            <Label htmlFor="notes" className="text-sm font-bold text-primary mb-3 block">Additional Notes</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Special requirements, coordination needs, AWI QCP, existing CAD available, phasing..."
              className="h-24 bg-cream/50 border-border focus:bg-white transition-colors"
            />
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-between pt-6 border-t border-border">
        <Button variant="outline" size="lg" onClick={onBack}>
          <ArrowLeft className="mr-2 w-5 h-5" /> Back
        </Button>
        <Button size="lg" variant="secondary" onClick={() => onNext(params, notes)} className="group px-8 font-semibold shadow-md shadow-secondary/20">
          Generate Reports <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </Button>
      </div>
    </div>
  );
}
