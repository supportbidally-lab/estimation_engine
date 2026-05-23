import { useState, useEffect } from "react";
import { Button, Card, CardContent, Input, Label, Textarea } from "@/components/ui";
import { ArrowRight, ArrowLeft, Info, Building2, Award, MapPin, Users, Gavel, Activity, Zap, Truck } from "lucide-react";
import type { EstimateParams, ScopeData } from "@workspace/api-client-react";

interface Step4ParamsProps {
  initialParams: EstimateParams;
  scopeData: ScopeData | null;
  onNext: (params: EstimateParams, notes: string) => void;
  onBack: () => void;
}

const PROJECT_TYPES = ["Residential", "Hospitality", "Healthcare", "Education", "Commercial", "Retail"];

const AWI_OPTIONS: Array<{ label: string; mult: number; desc: string }> = [
  { label: "Economy", mult: 0.85, desc: "AWI Economy / value tier" },
  { label: "Custom", mult: 1.0,  desc: "AWI Custom (default)" },
  { label: "Premium", mult: 1.25, desc: "AWI Premium / QCP" },
];

const LABOR_ZONES: Array<{ label: string; mult: number; desc: string }> = [
  { label: "Right-to-Work South",  mult: 0.90, desc: "TX, FL, AL, MS, AR, TN, SC, NC" },
  { label: "Standard",             mult: 1.00, desc: "OH, IN, MI, MO, KS, NE, IA (baseline)" },
  { label: "Mountain West",        mult: 1.05, desc: "CO, AZ, NV, UT, ID" },
  { label: "High-Wage",            mult: 1.25, desc: "NY, NJ, PA, MA, CT, CA, OR, WA" },
  { label: "Premium Metro",        mult: 1.40, desc: "NYC, SF Bay, Boston, DC" },
];

const COMPLEXITY: Array<{ label: string; mult: number; desc: string }> = [
  { label: "Standard",       mult: 1.0, desc: "Typical commercial work" },
  { label: "Complex",        mult: 1.2, desc: "Tight tolerances, custom details" },
  { label: "Ultra-Premium",  mult: 1.5, desc: "Bespoke, signature millwork" },
];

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

  const setNum = (key: keyof EstimateParams, value: number) =>
    setParams(p => ({ ...p, [key]: value } as EstimateParams));
  const setBool = (key: keyof EstimateParams, value: boolean) =>
    setParams(p => ({ ...p, [key]: value } as EstimateParams));
  const setStr = (key: keyof EstimateParams, value: string) =>
    setParams(p => ({ ...p, [key]: value } as EstimateParams));

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-up">
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 border border-secondary/20 text-xs font-mono text-gold-dim tracking-wider uppercase">
          Step 4 of 5
        </div>
        <h2 className="text-3xl md:text-4xl font-display font-bold text-primary">Confirm Project Parameters</h2>
        <p className="text-muted-foreground text-lg">Aligned with the A2Z Estimation Workbook &mdash; Inputs sheet</p>
      </div>

      {/* Project Type + AWI Grade */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-border/60 overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                <Building2 className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="text-base font-bold text-primary">Project Type</h3>
                <p className="text-xs text-muted-foreground">Drives library category &amp; default specs</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PROJECT_TYPES.map(t => {
                const isActive = params.projectType === t;
                return (
                  <button key={t} onClick={() => setStr('projectType', t)}
                    className={`px-3 py-2.5 rounded-lg text-sm font-medium border-2 transition-all ${isActive ? 'border-primary navy-gradient text-white shadow-md' : 'border-border bg-white hover:border-primary/30'}`}>
                    {t}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                <Award className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="text-base font-bold text-primary">AWI Grade</h3>
                <p className="text-xs text-muted-foreground">Per AWI / QCP standard</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {AWI_OPTIONS.map(opt => {
                const isActive = params.awiGrade === opt.label;
                return (
                  <button key={opt.label}
                    onClick={() => setParams(p => ({ ...p, awiGrade: opt.label, awiMult: opt.mult }))}
                    className={`p-3 rounded-xl text-center border-2 transition-all ${isActive ? 'border-primary navy-gradient text-white shadow-md' : 'border-border bg-white hover:border-primary/30'}`}>
                    <div className="font-semibold text-sm">{opt.label}</div>
                    <div className={`text-[10px] mt-1 ${isActive ? 'text-white/70' : 'text-muted-foreground'}`}>{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Labor Zone */}
      <Card className="border-border/60 overflow-hidden">
        <CardContent className="p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-9 h-9 rounded-lg bg-secondary/10 flex items-center justify-center">
              <MapPin className="w-5 h-5 text-secondary" />
            </div>
            <div>
              <h3 className="text-base font-bold text-primary">Labor Zone &amp; Region Multiplier</h3>
              <p className="text-xs text-muted-foreground">Cost-of-living adjustment per workbook &lsquo;14 Pricing Modifiers&rsquo;</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {LABOR_ZONES.map(z => {
              const isActive = params.laborZone === z.label;
              return (
                <button key={z.label}
                  onClick={() => setParams(p => ({ ...p, laborZone: z.label, regionMultiplier: z.mult }))}
                  className={`p-3 rounded-xl text-left border-2 transition-all ${isActive ? 'border-secondary bg-secondary/8 shadow-sm scale-[1.02]' : 'border-border bg-white hover:border-secondary/40'}`}>
                  <div className={`font-bold text-sm ${isActive ? 'text-primary' : 'text-foreground'}`}>{z.label}</div>
                  <div className="text-[11px] text-muted-foreground mt-1">{z.desc}</div>
                  <div className={`inline-block mt-2 px-2 py-0.5 rounded text-[10px] font-mono font-bold ${isActive ? 'gold-gradient text-primary' : 'bg-muted text-muted-foreground'}`}>
                    &times;{z.mult.toFixed(2)}
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Union / Prevailing Wage / Rush */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-border/60 overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <Users className="w-5 h-5 text-primary" />
              <h3 className="text-sm font-bold text-primary">Union Project?</h3>
            </div>
            <p className="text-[11px] text-muted-foreground mb-3">Triggers union wage premium (~+35%)</p>
            <div className="grid grid-cols-2 gap-2">
              {[true, false].map(v => (
                <button key={String(v)} onClick={() => setBool('unionProject', v)}
                  className={`py-2.5 rounded-lg text-sm font-semibold border-2 transition-all ${params.unionProject === v ? 'border-primary navy-gradient text-white' : 'border-border bg-white hover:border-primary/30'}`}>
                  {v ? 'Yes' : 'No'}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <Gavel className="w-5 h-5 text-primary" />
              <h3 className="text-sm font-bold text-primary">Prevailing Wage?</h3>
            </div>
            <p className="text-[11px] text-muted-foreground mb-3">Davis-Bacon (federal/public, ~+40%)</p>
            <div className="grid grid-cols-2 gap-2">
              {[true, false].map(v => (
                <button key={String(v)} onClick={() => setBool('prevailingWage', v)}
                  className={`py-2.5 rounded-lg text-sm font-semibold border-2 transition-all ${params.prevailingWage === v ? 'border-primary navy-gradient text-white' : 'border-border bg-white hover:border-primary/30'}`}>
                  {v ? 'Yes' : 'No'}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <Zap className="w-5 h-5 text-secondary" />
              <h3 className="text-sm font-bold text-primary">Rush Charge?</h3>
            </div>
            <p className="text-[11px] text-muted-foreground mb-3">Compressed-schedule surcharge</p>
            <div className="grid grid-cols-2 gap-2 mb-3">
              {[true, false].map(v => (
                <button key={String(v)} onClick={() => setBool('rushCharge', v)}
                  className={`py-2.5 rounded-lg text-sm font-semibold border-2 transition-all ${params.rushCharge === v ? 'border-secondary gold-gradient text-primary' : 'border-border bg-white hover:border-secondary/40'}`}>
                  {v ? 'Yes' : 'No'}
                </button>
              ))}
            </div>
            {params.rushCharge && (
              <div>
                <Label className="text-[11px] text-muted-foreground">Surcharge %</Label>
                <Input type="number" step="0.05" min={0} max={1}
                  value={params.rushSurchargePct ?? 0.20}
                  onChange={e => setNum('rushSurchargePct', Number(e.target.value))}
                  className="h-9 mt-1"/>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Complexity + Distance to site */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-border/60 overflow-hidden md:col-span-2">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-5">
              <Activity className="w-5 h-5 text-primary" />
              <div>
                <h3 className="text-base font-bold text-primary">Project Complexity</h3>
                <p className="text-xs text-muted-foreground">Tightness of tolerances &amp; custom detail effort</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {COMPLEXITY.map(c => {
                const isActive = params.complexityMultiplier === c.mult;
                return (
                  <button key={c.label} onClick={() => setNum('complexityMultiplier', c.mult)}
                    className={`p-3 rounded-xl text-center border-2 transition-all ${isActive ? 'border-primary navy-gradient text-white shadow-md' : 'border-border bg-white hover:border-primary/30'}`}>
                    <div className="font-semibold text-sm">{c.label}</div>
                    <div className={`text-[10px] mt-1 ${isActive ? 'text-white/70' : 'text-muted-foreground'}`}>{c.desc}</div>
                    <div className={`inline-block mt-2 px-2 py-0.5 rounded text-[10px] font-mono font-bold ${isActive ? 'gold-gradient text-primary' : 'bg-muted text-muted-foreground'}`}>
                      &times;{c.mult.toFixed(2)}
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <Truck className="w-5 h-5 text-primary" />
              <h3 className="text-sm font-bold text-primary">Distance to Site</h3>
            </div>
            <p className="text-[11px] text-muted-foreground mb-3">Miles from shop &mdash; drives transportation cost</p>
            <div className="relative">
              <Input type="number" min={0} step={10}
                value={params.distanceToSiteMi ?? 50}
                onChange={e => setNum('distanceToSiteMi', Number(e.target.value))}
                className="h-11 pr-12 font-mono text-lg"/>
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-mono">mi</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {scopeData?.detailingLevel && (
        <div className="flex items-start gap-3 bg-secondary/5 p-4 rounded-xl border border-secondary/15">
          <Info className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
          <p className="text-sm text-primary/80">
            <strong className="text-primary">AI Detected detailing: {scopeData.detailingLevel}</strong>
            {scopeData.detailingReason && <> &mdash; {scopeData.detailingReason}</>}.
            This drives the shop / production-hours multiplier in the background.
          </p>
        </div>
      )}

      <Card className="border-border/60 overflow-hidden">
        <CardContent className="p-6">
          <Label htmlFor="notes" className="text-sm font-bold text-primary mb-3 block">Additional Notes</Label>
          <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)}
            placeholder="Special requirements, coordination needs, AWI QCP, existing CAD available, phasing..."
            className="h-24 bg-cream/50 border-border focus:bg-white transition-colors"/>
        </CardContent>
      </Card>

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
