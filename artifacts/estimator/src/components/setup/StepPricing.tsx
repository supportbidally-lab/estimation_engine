import { Button, Card, CardContent } from "@/components/ui";
import { DollarSign, ArrowRight, ArrowLeft, Percent, TrendingUp } from "lucide-react";

interface StepPricingProps {
  data: Record<string, any>;
  onChange: (data: Record<string, any>) => void;
  onNext: () => void;
  onBack: () => void;
}

export function StepPricing({ data, onChange, onNext, onBack }: StepPricingProps) {
  const update = (field: string, value: any) => onChange({ ...data, [field]: value });

  const isValid = data.laborRateLow && data.laborRateHigh;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-display font-bold text-primary flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
            <DollarSign className="w-5 h-5 text-emerald-600" />
          </div>
          Pricing & Rate Structure
        </h2>
        <p className="text-muted-foreground mt-2">
          Your labor rates and markup structure help us generate estimates that match your actual pricing.
          This data is kept strictly confidential.
        </p>
      </div>

      <Card className="border-secondary/20 bg-secondary/5">
        <CardContent className="p-4 flex items-start gap-3">
          <TrendingUp className="w-5 h-5 text-secondary mt-0.5 shrink-0" />
          <div className="text-sm text-primary">
            <strong>Why this matters:</strong> Instead of using generic industry rates ($38–$65/hr),
            we'll use your actual rates to generate estimates that reflect your real costs.
            Your data is encrypted and never shared.
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-5">
        <div>
          <label className="text-sm font-medium text-primary block mb-1.5">
            Shop Labor Rate (Low) <span className="text-red-400">*</span>
          </label>
          <div className="relative">
            <DollarSign className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <input
              type="number"
              min="0"
              max="500"
              value={data.laborRateLow ?? ""}
              onChange={e => update("laborRateLow", parseInt(e.target.value) || 0)}
              placeholder="e.g. 38"
              className="w-full pl-10 pr-16 py-2.5 border border-border rounded-lg focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none bg-white"
            />
            <span className="absolute right-3 top-3 text-sm text-muted-foreground">/ hour</span>
          </div>
        </div>

        <div>
          <label className="text-sm font-medium text-primary block mb-1.5">
            Shop Labor Rate (High) <span className="text-red-400">*</span>
          </label>
          <div className="relative">
            <DollarSign className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <input
              type="number"
              min="0"
              max="500"
              value={data.laborRateHigh ?? ""}
              onChange={e => update("laborRateHigh", parseInt(e.target.value) || 0)}
              placeholder="e.g. 65"
              className="w-full pl-10 pr-16 py-2.5 border border-border rounded-lg focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none bg-white"
            />
            <span className="absolute right-3 top-3 text-sm text-muted-foreground">/ hour</span>
          </div>
        </div>

        <div>
          <label className="text-sm font-medium text-primary block mb-1.5">
            Overhead %
          </label>
          <div className="relative">
            <Percent className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <input
              type="number"
              min="0"
              max="100"
              value={data.overheadPercent ?? ""}
              onChange={e => update("overheadPercent", parseInt(e.target.value) || 0)}
              placeholder="e.g. 15"
              className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none bg-white"
            />
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">Typical range: 10–25%</p>
        </div>

        <div>
          <label className="text-sm font-medium text-primary block mb-1.5">
            Profit Margin %
          </label>
          <div className="relative">
            <Percent className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <input
              type="number"
              min="0"
              max="100"
              value={data.profitPercent ?? ""}
              onChange={e => update("profitPercent", parseInt(e.target.value) || 0)}
              placeholder="e.g. 10"
              className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none bg-white"
            />
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">Typical range: 8–15%</p>
        </div>

        <div>
          <label className="text-sm font-medium text-primary block mb-1.5">
            Markup %
          </label>
          <div className="relative">
            <Percent className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <input
              type="number"
              min="0"
              max="200"
              value={data.markupPercent ?? ""}
              onChange={e => update("markupPercent", parseInt(e.target.value) || 0)}
              placeholder="e.g. 35"
              className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none bg-white"
            />
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">Material markup; typical range: 20–50%</p>
        </div>
      </div>

      {data.laborRateLow > 0 && data.laborRateHigh > 0 && (
        <Card className="border-l-4 border-l-secondary bg-secondary/5">
          <CardContent className="p-4">
            <div className="text-sm text-primary">
              <strong>Your Rate Range:</strong>{" "}
              <span className="font-mono text-secondary font-bold">
                ${data.laborRateLow} – ${data.laborRateHigh}/hr
              </span>
              {data.overheadPercent > 0 && (
                <span className="text-muted-foreground ml-2">
                  + {data.overheadPercent}% overhead
                </span>
              )}
              {data.profitPercent > 0 && (
                <span className="text-muted-foreground ml-2">
                  + {data.profitPercent}% profit
                </span>
              )}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Future estimates will use these rates instead of industry defaults.
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex justify-between pt-4">
        <Button onClick={onBack} variant="outline" className="gap-2">
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>
        <Button onClick={onNext} disabled={!isValid} variant="secondary" className="gap-2 font-semibold">
          Continue to Project History <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
