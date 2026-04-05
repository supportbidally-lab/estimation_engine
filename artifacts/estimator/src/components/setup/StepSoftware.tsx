import { Button } from "@/components/ui";
import { Monitor, ArrowRight, ArrowLeft, CheckSquare } from "lucide-react";

interface StepSoftwareProps {
  data: Record<string, any>;
  onChange: (data: Record<string, any>) => void;
  onNext: () => void;
  onBack: () => void;
}

const estimatingSoftwareOptions = [
  "WoodCAD|CAM", "Cabinet Vision", "Microvellum", "Planit Fusion",
  "Excel/Spreadsheets", "Sage Estimating", "ProEst", "CutList Plus",
  "Bidally AI", "None / Manual", "Other",
];

const cadSoftwareOptions = [
  "AutoCAD", "Revit", "SketchUp", "SolidWorks",
  "Cabinet Vision", "Microvellum", "2020 Design", "Chief Architect",
  "Fusion 360", "Rhino", "Other",
];

const projectMgmtOptions = [
  "Procore", "BuilderTrend", "PlanGrid", "Bluebeam Revu",
  "MS Project", "Monday.com", "Asana", "Trello",
  "Excel/Sheets", "None", "Other",
];

const accountingOptions = [
  "QuickBooks", "Sage", "Xero", "FreshBooks",
  "NetSuite", "Foundation", "Other", "None",
];

function MultiSelect({ options, selected, onChange, label }: {
  options: string[];
  selected: string[];
  onChange: (val: string[]) => void;
  label: string;
}) {
  const toggle = (opt: string) => {
    const next = selected.includes(opt) ? selected.filter(s => s !== opt) : [...selected, opt];
    onChange(next);
  };

  return (
    <div>
      <label className="text-sm font-medium text-primary block mb-3">{label}</label>
      <div className="flex flex-wrap gap-2">
        {options.map(opt => (
          <button
            key={opt}
            onClick={() => toggle(opt)}
            className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-all flex items-center gap-1.5 ${
              selected.includes(opt)
                ? "bg-secondary text-white border-secondary"
                : "bg-white text-primary border-border hover:border-secondary/40"
            }`}
          >
            <CheckSquare className={`w-3 h-3 ${selected.includes(opt) ? "text-white" : "text-muted-foreground/30"}`} />
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

export function StepSoftware({ data, onChange, onNext, onBack }: StepSoftwareProps) {
  const update = (field: string, value: any) => onChange({ ...data, [field]: value });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-display font-bold text-primary flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
            <Monitor className="w-5 h-5 text-emerald-600" />
          </div>
          Software & Tools
        </h2>
        <p className="text-muted-foreground mt-2">
          What tools do you currently use? This helps us integrate smoothly with your existing workflow.
        </p>
      </div>

      <MultiSelect
        label="Estimating Software"
        options={estimatingSoftwareOptions}
        selected={data.estimatingSoftware || []}
        onChange={val => update("estimatingSoftware", val)}
      />

      <MultiSelect
        label="CAD / Design Software"
        options={cadSoftwareOptions}
        selected={data.cadSoftware || []}
        onChange={val => update("cadSoftware", val)}
      />

      <MultiSelect
        label="Project Management Software"
        options={projectMgmtOptions}
        selected={data.projectMgmtSoftware || []}
        onChange={val => update("projectMgmtSoftware", val)}
      />

      <div>
        <label className="text-sm font-medium text-primary block mb-3">Accounting Software</label>
        <div className="flex flex-wrap gap-2">
          {accountingOptions.map(opt => (
            <button
              key={opt}
              onClick={() => update("accountingSoftware", opt)}
              className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-all ${
                data.accountingSoftware === opt
                  ? "bg-secondary text-white border-secondary"
                  : "bg-white text-primary border-border hover:border-secondary/40"
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="text-sm font-medium text-primary block mb-1.5">
          Other Software / Notes
        </label>
        <textarea
          value={data.otherSoftware || ""}
          onChange={e => update("otherSoftware", e.target.value)}
          placeholder="Any other software, tools, or systems you use..."
          rows={3}
          className="w-full px-4 py-2.5 border border-border rounded-lg focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none bg-white resize-none"
        />
      </div>

      <div className="flex justify-between pt-4">
        <Button onClick={onBack} variant="outline" className="gap-2">
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>
        <Button onClick={onNext} variant="secondary" className="gap-2 font-semibold">
          Continue to Pricing <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
