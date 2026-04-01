import { Button } from "@/components/ui";
import { Layers, ArrowRight, ArrowLeft, CheckSquare } from "lucide-react";

interface StepSpecialtiesProps {
  data: Record<string, any>;
  onChange: (data: Record<string, any>) => void;
  onNext: () => void;
  onBack: () => void;
}

const specialties = [
  { id: "architectural_millwork", label: "Architectural Millwork", desc: "Custom architectural woodwork, paneling, trim" },
  { id: "commercial_casework", label: "Commercial Casework", desc: "Cabinets, counters, and casework for commercial spaces" },
  { id: "residential_cabinetry", label: "Residential Cabinetry", desc: "Kitchen, bath, and custom residential cabinetry" },
  { id: "store_fixtures", label: "Store Fixtures & Displays", desc: "Retail fixtures, display cases, merchandising" },
  { id: "hospitality", label: "Hospitality & Restaurant", desc: "Hotel lobbies, bars, restaurant interiors" },
  { id: "healthcare", label: "Healthcare & Lab Casework", desc: "Medical, dental, and laboratory millwork" },
  { id: "education", label: "Education & Institutional", desc: "Schools, libraries, government facilities" },
  { id: "doors_frames", label: "Doors & Frames", desc: "Wood doors, hollow metal frames, hardware" },
  { id: "stairs_railings", label: "Stairs & Railings", desc: "Custom staircases, handrails, guardrails" },
  { id: "reception_desks", label: "Reception & Specialty", desc: "Reception desks, nurse stations, specialty items" },
  { id: "wall_panels", label: "Wall Panels & Cladding", desc: "Wood wall panels, acoustic panels, wainscot" },
  { id: "closets_storage", label: "Closets & Storage", desc: "Walk-in closets, built-in storage systems" },
];

const projectTypes = [
  "New Construction", "Renovation / Remodel", "Tenant Improvement",
  "Design-Build", "Design-Bid-Build", "Fast-Track",
];

const projectSizes = [
  "Under $50K", "$50K - $100K", "$100K - $250K",
  "$250K - $500K", "$500K - $1M", "$1M+",
];

const projectVolumes = [
  "1-5 per year", "6-15 per year", "16-30 per year",
  "31-50 per year", "50+ per year",
];

export function StepSpecialties({ data, onChange, onNext, onBack }: StepSpecialtiesProps) {
  const selected: string[] = data.millworkSpecialties || [];

  const toggleSpecialty = (id: string) => {
    const next = selected.includes(id) ? selected.filter(s => s !== id) : [...selected, id];
    onChange({ ...data, millworkSpecialties: next });
  };

  const update = (field: string, value: any) => onChange({ ...data, [field]: value });

  const isValid = selected.length >= 1;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-display font-bold text-primary flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center">
            <Layers className="w-5 h-5 text-violet-600" />
          </div>
          Millwork Specialties
        </h2>
        <p className="text-muted-foreground mt-2">
          Select all areas of millwork your company specializes in. This helps calibrate our AI analysis.
        </p>
      </div>

      <div>
        <label className="text-sm font-medium text-primary block mb-3">
          Areas of Service <span className="text-red-400">*</span>
          <span className="text-muted-foreground font-normal ml-2">(Select at least 1)</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {specialties.map(s => (
            <button
              key={s.id}
              onClick={() => toggleSpecialty(s.id)}
              className={`text-left p-3 rounded-lg border transition-all ${
                selected.includes(s.id)
                  ? "bg-secondary/10 border-secondary ring-1 ring-secondary/30"
                  : "bg-white border-border hover:border-secondary/40"
              }`}
            >
              <div className="flex items-start gap-2">
                <CheckSquare
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    selected.includes(s.id) ? "text-secondary" : "text-muted-foreground/30"
                  }`}
                />
                <div>
                  <div className="font-medium text-sm text-primary">{s.label}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">{s.desc}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="text-sm font-medium text-primary block mb-1.5">
          Primary Focus
        </label>
        <select
          value={data.primaryFocus || ""}
          onChange={e => update("primaryFocus", e.target.value)}
          className="w-full px-4 py-2.5 border border-border rounded-lg focus:ring-2 focus:ring-secondary/30 focus:border-secondary outline-none bg-white"
        >
          <option value="">Select your primary focus area...</option>
          {specialties.filter(s => selected.includes(s.id)).map(s => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-sm font-medium text-primary block mb-3">
          Project Types You Handle
        </label>
        <div className="flex flex-wrap gap-2">
          {projectTypes.map(type => {
            const sel: string[] = data.projectTypes || [];
            const active = sel.includes(type);
            return (
              <button
                key={type}
                onClick={() => {
                  const next = active ? sel.filter(t => t !== type) : [...sel, type];
                  update("projectTypes", next);
                }}
                className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-all ${
                  active
                    ? "bg-secondary text-white border-secondary"
                    : "bg-white text-primary border-border hover:border-secondary/40"
                }`}
              >
                {type}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <div>
          <label className="text-sm font-medium text-primary block mb-3">Typical Project Size</label>
          <div className="flex flex-wrap gap-2">
            {projectSizes.map(size => (
              <button
                key={size}
                onClick={() => update("typicalProjectSize", size)}
                className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-all ${
                  data.typicalProjectSize === size
                    ? "bg-secondary text-white border-secondary"
                    : "bg-white text-primary border-border hover:border-secondary/40"
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-sm font-medium text-primary block mb-3">Annual Project Volume</label>
          <div className="flex flex-wrap gap-2">
            {projectVolumes.map(vol => (
              <button
                key={vol}
                onClick={() => update("annualProjectVolume", vol)}
                className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-all ${
                  data.annualProjectVolume === vol
                    ? "bg-secondary text-white border-secondary"
                    : "bg-white text-primary border-border hover:border-secondary/40"
                }`}
              >
                {vol}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex justify-between pt-4">
        <Button onClick={onBack} variant="outline" className="gap-2">
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>
        <Button onClick={onNext} disabled={!isValid} variant="secondary" className="gap-2 font-semibold">
          Continue to Operations <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
