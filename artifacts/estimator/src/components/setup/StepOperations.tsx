import { Button, Card, CardContent } from "@/components/ui";
import { Settings, ArrowRight, ArrowLeft, Wrench, Truck, Factory, HardHat } from "lucide-react";

interface StepOperationsProps {
  data: Record<string, any>;
  onChange: (data: Record<string, any>) => void;
  onNext: () => void;
  onBack: () => void;
}

interface OptionGroup {
  field: string;
  label: string;
  icon: React.ReactNode;
  options: { value: string; label: string; desc: string }[];
}

const optionGroups: OptionGroup[] = [
  {
    field: "installationMethod",
    label: "Installation",
    icon: <HardHat className="w-5 h-5 text-emerald-600" />,
    options: [
      { value: "in_house", label: "In-House", desc: "Own installation crews" },
      { value: "outsourced", label: "Outsourced", desc: "Subcontracted installers" },
      { value: "hybrid", label: "Hybrid", desc: "Mix of both depending on project" },
      { value: "no_install", label: "No Installation", desc: "Fabrication & delivery only" },
    ],
  },
  {
    field: "submittalsMethod",
    label: "Submittals / Shop Drawings",
    icon: <Wrench className="w-5 h-5 text-emerald-600" />,
    options: [
      { value: "in_house", label: "In-House", desc: "Own drafting team" },
      { value: "outsourced", label: "Outsourced", desc: "External drafting service" },
      { value: "hybrid", label: "Hybrid", desc: "Combination approach" },
    ],
  },
  {
    field: "cncCapability",
    label: "CNC / Manufacturing",
    icon: <Factory className="w-5 h-5 text-violet-600" />,
    options: [
      { value: "in_house", label: "In-House CNC", desc: "Own CNC machines & operators" },
      { value: "outsourced", label: "Outsourced", desc: "CNC work sent to external shops" },
      { value: "hybrid", label: "Hybrid", desc: "Some in-house, some outsourced" },
      { value: "manual_only", label: "No CNC", desc: "Traditional manual fabrication" },
    ],
  },
  {
    field: "deliveryMethod",
    label: "Delivery / Logistics",
    icon: <Truck className="w-5 h-5 text-amber-600" />,
    options: [
      { value: "own_fleet", label: "Own Fleet", desc: "Company-owned delivery trucks" },
      { value: "third_party", label: "Third-Party", desc: "External freight/delivery service" },
      { value: "hybrid", label: "Hybrid", desc: "Own trucks + overflow to 3rd party" },
    ],
  },
  {
    field: "finishingCapability",
    label: "Finishing / Painting",
    icon: <Settings className="w-5 h-5 text-rose-600" />,
    options: [
      { value: "in_house", label: "In-House", desc: "Own spray booth & finishing dept" },
      { value: "outsourced", label: "Outsourced", desc: "External finishing vendor" },
      { value: "hybrid", label: "Hybrid", desc: "Both in-house and outsourced" },
      { value: "unfinished", label: "Ship Unfinished", desc: "Raw/primed only" },
    ],
  },
];

export function StepOperations({ data, onChange, onNext, onBack }: StepOperationsProps) {
  const update = (field: string, value: any) => onChange({ ...data, [field]: value });

  const isValid = data.installationMethod && data.submittalsMethod && data.cncCapability;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-display font-bold text-primary flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
            <Settings className="w-5 h-5 text-emerald-600" />
          </div>
          Operations & Capabilities
        </h2>
        <p className="text-muted-foreground mt-2">
          How does your shop operate? This helps us factor in labor costs and timelines accurately.
        </p>
      </div>

      <div className="space-y-6">
        {optionGroups.map(group => (
          <div key={group.field}>
            <label className="text-sm font-medium text-primary mb-3 flex items-center gap-2">
              {group.icon} {group.label}
              {["installationMethod", "submittalsMethod", "cncCapability"].includes(group.field) && (
                <span className="text-red-400">*</span>
              )}
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {group.options.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => update(group.field, opt.value)}
                  className={`text-left p-3 rounded-lg border transition-all ${
                    data[group.field] === opt.value
                      ? "bg-secondary/10 border-secondary ring-1 ring-secondary/30"
                      : "bg-white border-border hover:border-secondary/40"
                  }`}
                >
                  <div className="font-medium text-sm text-primary">{opt.label}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card className="border-border/60">
          <CardContent className="p-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={data.warehouseSpace || false}
                onChange={e => update("warehouseSpace", e.target.checked)}
                className="w-5 h-5 rounded border-border text-secondary focus:ring-secondary"
              />
              <div>
                <div className="font-medium text-sm text-primary">Warehouse / Storage Space</div>
                <div className="text-[11px] text-muted-foreground">Do you have dedicated warehouse space?</div>
              </div>
            </label>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardContent className="p-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={data.unionShop || false}
                onChange={e => update("unionShop", e.target.checked)}
                className="w-5 h-5 rounded border-border text-secondary focus:ring-secondary"
              />
              <div>
                <div className="font-medium text-sm text-primary">Union Shop</div>
                <div className="text-[11px] text-muted-foreground">Is your shop unionized?</div>
              </div>
            </label>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-between pt-4">
        <Button onClick={onBack} variant="outline" className="gap-2">
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>
        <Button onClick={onNext} disabled={!isValid} variant="secondary" className="gap-2 font-semibold">
          Continue to Software <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
