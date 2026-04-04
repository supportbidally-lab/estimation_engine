import { useState, useCallback, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { TrainingUpload } from "@/components/TrainingUpload";
import {
  Upload, FileText, Cpu, Download, ChevronRight, ChevronLeft,
  CheckCircle2, AlertCircle, Loader2, BarChart3, X, Building2,
  User, AlertTriangle, FileDown, FileSpreadsheet, DollarSign,
  Settings, ChevronDown, Shield, Wrench, Hammer, Package, Clock,
  Hash, Link2, HelpCircle, Zap, Layers, TrendingUp, Search, Database,
  MessageSquare, Send, Sparkles,
} from "lucide-react";

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
const inputCls = "w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9A84C] focus:border-transparent bg-white";

interface ProjectInfo {
  project_name: string;
  project_address: string;
  project_type: string;
  building_type: string;
  gc_name: string;
  gc_contact: string;
  architect_name: string;
  architect_contact: string;
  bid_date: string;
  bid_number: string;
  bid_validity_days: number;
  bond_required: boolean;
  bond_rate: number;
  prevailing_wage: boolean;
  prevailing_wage_multiplier: number;
  union_labor: boolean;
  union_labor_multiplier: number;
  union_benefits_pct: number;
  project_location_city: string;
  project_location_state: string;
  construction_start_date: string;
  installation_date: string;
  liquidated_damages: boolean;
  liquidated_damages_per_day: number;
  liquidated_damages_days: number;
  dbe_mbe_wbe: string;
  client_name: string;
  client_email: string;
  scope_inclusions: string[];
  scope_exclusions: string;
  notes: string;
  linked_project_id: number | null;
}

interface BidSettings {
  awi_grade: string;
  primary_material: string;
  primary_finish: string;
  hardware_tier: string;
  labor_rate_shop: number;
  labor_rate_field: number;
  labor_rate_finish: number;
  labor_burden_pct: number;
  overtime_multiplier: number;
  overhead_pct: number;
  profit_pct: number;
  escalation_pct: number;
  waste_factor_pct: number;
  contingency_pct: number;
  delivery_pct: number;
  insurance_pct: number;
  sales_tax_pct: number;
  small_tools_pct: number;
  supervision_pct: number;
  permit_fees_pct: number;
  design_fee_pct: number;
  fuel_surcharge_pct: number;
}

interface ExistingProject {
  id: number;
  projectName: string;
  clientCompany: string;
  refNum: string;
  projectInfoData?: Record<string, any>;
  uploadedFiles?: { name: string; type: string }[];
}

interface PricingDbInfo {
  pricingDbId: string;
  filename: string;
  total_entries: number;
  sample: { item_name: string; category: string; material_unit_cost: number; unit: string }[];
}

interface WizardState {
  step: 1 | 2 | 3 | 4 | 5;
  projectInfo: ProjectInfo;
  settings: BidSettings;
  files: File[];
  linkedFiles: { name: string; type: string }[];
  jobId: string;
  extracted: any;
  bidResult: any;
  bidMeta: any;
  progress: number;
  currentStep: string;
  error: string;
  pricingDb: PricingDbInfo | null;
  inputMode: "upload" | "prompt";
  promptText: string;
}

const INITIAL_PROJECT_INFO: ProjectInfo = {
  project_name: "", project_address: "", project_type: "", building_type: "",
  gc_name: "", gc_contact: "", architect_name: "", architect_contact: "",
  bid_date: "", bid_number: "", bid_validity_days: 30,
  bond_required: false, bond_rate: 1.5, prevailing_wage: false,
  prevailing_wage_multiplier: 1.35,
  union_labor: false, union_labor_multiplier: 1.25, union_benefits_pct: 35,
  project_location_city: "", project_location_state: "",
  construction_start_date: "", installation_date: "",
  liquidated_damages: false, liquidated_damages_per_day: 500, liquidated_damages_days: 0,
  dbe_mbe_wbe: "",
  client_name: "", client_email: "",
  scope_inclusions: [], scope_exclusions: "", notes: "",
  linked_project_id: null, user_prompt: "",
};

const INITIAL_SETTINGS: BidSettings = {
  awi_grade: "Premium", primary_material: "Maple Plywood", primary_finish: "Paint",
  hardware_tier: "Mid-Grade", labor_rate_shop: 48, labor_rate_field: 55,
  labor_rate_finish: 42, labor_burden_pct: 32, overtime_multiplier: 1.5,
  overhead_pct: 15, profit_pct: 10, escalation_pct: 0,
  waste_factor_pct: 10, contingency_pct: 5, delivery_pct: 3, insurance_pct: 4,
  sales_tax_pct: 0, small_tools_pct: 2, supervision_pct: 5,
  permit_fees_pct: 0, design_fee_pct: 0, fuel_surcharge_pct: 0,
};

const INITIAL: WizardState = {
  step: 1, projectInfo: { ...INITIAL_PROJECT_INFO }, settings: { ...INITIAL_SETTINGS },
  files: [], linkedFiles: [], jobId: "", extracted: null, bidResult: null, bidMeta: null,
  progress: 0, currentStep: "", error: "", pricingDb: null,
  inputMode: "upload", promptText: "",
};

const PROJECT_TYPES = ["New Construction", "Renovation", "Tenant Improvement", "Addition", "Remodel"];
const BUILDING_TYPES = ["Commercial Office", "Healthcare", "Hospitality", "Education", "Residential", "Retail", "Restaurant", "Mixed-Use", "Government", "Religious", "Other"];
const AWI_GRADES = ["Economy", "Premium", "Custom"];
const MATERIALS = ["Maple Plywood", "Oak Plywood", "Cherry Plywood", "Walnut Plywood", "MDF", "Particle Board", "Solid Maple", "Solid Oak", "Solid Cherry", "Solid Walnut", "Pine"];
const FINISHES = ["Paint", "Stain & Lacquer", "Laminate (Wilsonart)", "Laminate (Formica)", "Thermofoil", "Natural Clear Coat", "Custom Finish"];
const HARDWARE_TIERS = ["Builder Grade", "Mid-Grade", "Premium", "Specified"];
const US_STATES = ["AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY"];
const SCOPE_OPTIONS = ["Casework", "Countertops", "Trim / Moulding", "Doors & Frames", "Wall Paneling", "Shelving", "Reception Desk", "Custom Millwork", "Hardware", "Specialty Items"];

const ESSENTIAL_FILES = [
  { label: "Floor Plans", desc: "All floors — show millwork layout" },
  { label: "Interior Elevations", desc: "Millwork elevations with dimensions" },
  { label: "Division 06 Specs", desc: "Woodwork specification section" },
];
const RECOMMENDED_FILES = [
  { label: "Detail Sheets", desc: "Moulding profiles, edge details, joinery" },
  { label: "Finish Schedule", desc: "Material & finish specifications" },
  { label: "Door Schedule", desc: "Door types, sizes, hardware" },
  { label: "Hardware Schedule", desc: "Hardware sets and specifications" },
  { label: "RCPs", desc: "Crown, valance, ceiling millwork" },
  { label: "Addenda", desc: "Any addenda or clarifications" },
];

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block text-[10px] font-bold text-[#0a200a] uppercase tracking-[0.15em] mb-1.5">
      {children}{required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex items-center gap-2.5 cursor-pointer">
      <button type="button" role="switch" aria-checked={checked} aria-label={label}
        onClick={() => onChange(!checked)}
        className={`w-9 h-5 rounded-full relative transition-colors ${checked ? "bg-[#0a200a]" : "bg-gray-300"}`}>
        <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-4" : "translate-x-0.5"}`} />
      </button>
      <span className="text-xs text-gray-600">{label}</span>
    </label>
  );
}

function SectionDivider({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-3 pt-4">
      <div className="h-px flex-1 bg-gray-200" />
      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">{title}</span>
      <div className="h-px flex-1 bg-gray-200" />
    </div>
  );
}

function StepBar({ current }: { current: number }) {
  const labels = ["Project Info", "Upload", "AI Analysis", "Pricing", "Review & Bid"];
  const icons = [User, Upload, Cpu, DollarSign, BarChart3];
  return (
    <div className="flex items-center justify-center gap-0 mb-8 px-4">
      {labels.map((label, i) => {
        const s = i + 1;
        const done = current > s;
        const active = current === s;
        const Icon = icons[i];
        return (
          <div key={s} className="flex items-center">
            <div className="flex flex-col items-center gap-1">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all
                ${done ? "bg-[#C9A84C] border-[#C9A84C] text-white" :
                  active ? "bg-[#0a200a] border-[#C9A84C] text-white" :
                  "bg-white border-gray-300 text-gray-400"}`}>
                {done ? <CheckCircle2 size={18} /> : <Icon size={18} />}
              </div>
              <span className={`text-[10px] font-medium hidden sm:block ${active ? "text-[#0a200a]" : done ? "text-[#C9A84C]" : "text-gray-400"}`}>{label}</span>
            </div>
            {i < 4 && <div className={`w-10 sm:w-16 h-0.5 mx-1 transition-all ${current > s ? "bg-[#C9A84C]" : "bg-gray-200"}`} />}
          </div>
        );
      })}
    </div>
  );
}

function Step1Info({ state, setState }: { state: WizardState; setState: React.Dispatch<React.SetStateAction<WizardState>> }) {
  const { projectInfo } = state;
  const [projects, setProjects] = useState<ExistingProject[]>([]);
  const [showBidSettings, setShowBidSettings] = useState(false);
  const [showOptional, setShowOptional] = useState(false);

  useEffect(() => {
    fetch(`${BASE_URL}/api/projects`, { credentials: "include" })
      .then(r => r.ok ? r.json() : { data: [] })
      .then(d => setProjects(d.data || []))
      .catch(() => {});
  }, []);

  const set = (field: keyof ProjectInfo) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setState(s => ({ ...s, projectInfo: { ...s.projectInfo, [field]: e.target.value } }));
  const setBool = (field: keyof ProjectInfo) => (v: boolean) =>
    setState(s => ({ ...s, projectInfo: { ...s.projectInfo, [field]: v } }));
  const toggleScope = (scope: string) => {
    setState(s => {
      const cur = s.projectInfo.scope_inclusions;
      return { ...s, projectInfo: { ...s.projectInfo, scope_inclusions: cur.includes(scope) ? cur.filter(x => x !== scope) : [...cur, scope] } };
    });
  };

  const handleProjectSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = parseInt(e.target.value, 10);
    if (!id) { setState(s => ({ ...s, projectInfo: { ...INITIAL_PROJECT_INFO }, linkedFiles: [] })); return; }
    const proj = projects.find(p => p.id === id);
    if (!proj) return;
    const info = proj.projectInfoData || {};
    setState(s => ({
      ...s, linkedFiles: Array.isArray(proj.uploadedFiles) ? proj.uploadedFiles : [],
      projectInfo: {
        ...INITIAL_PROJECT_INFO, project_name: proj.projectName || "",
        client_name: proj.clientCompany || "", linked_project_id: proj.id,
        project_type: info.project_type || "", building_type: info.building_type || "",
        architect_name: info.architect_name || "", gc_name: info.general_contractor || "",
        project_address: info.project_address || "",
        scope_inclusions: Array.isArray(info.scope_inclusions) ? info.scope_inclusions : [],
        scope_exclusions: info.scope_exclusions || "", notes: info.notes || "",
      },
    }));
  };

  const canContinue = projectInfo.project_name.trim().length > 0;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#0a200a] mb-4"><Building2 size={26} className="text-[#C9A84C]" /></div>
        <h2 className="text-2xl font-bold text-[#0a200a]">Project & Bid Information</h2>
        <p className="text-gray-500 mt-1 text-sm">Enter project details, bid requirements, and contractor information</p>
      </div>

      {projects.length > 0 && (
        <div className="mb-6 bg-[#0a200a]/5 border border-[#0a200a]/10 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2"><Search size={14} className="text-[#C9A84C]" /><span className="text-[10px] font-bold text-[#0a200a] uppercase tracking-widest">Load from Existing Project</span></div>
          <select className={inputCls} onChange={handleProjectSelect} defaultValue="">
            <option value="">Select a project...</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.projectName}{p.clientCompany ? ` — ${p.clientCompany}` : ""}{p.refNum ? ` (${p.refNum})` : ""}</option>)}
          </select>
        </div>
      )}

      <SectionDivider title="Project Details" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
        <div className="sm:col-span-2"><FieldLabel required>Project Name</FieldLabel><input className={inputCls} value={projectInfo.project_name} onChange={set("project_name")} placeholder="Enter project name" /></div>
        <div><FieldLabel>Client / Company</FieldLabel><input className={inputCls} value={projectInfo.client_name} onChange={set("client_name")} placeholder="Client name" /></div>
        <div><FieldLabel>Project Address</FieldLabel><input className={inputCls} value={projectInfo.project_address} onChange={set("project_address")} placeholder="City, State" /></div>
        <div><FieldLabel>Project Type</FieldLabel><select className={inputCls} value={projectInfo.project_type} onChange={set("project_type")}><option value="">Select...</option>{PROJECT_TYPES.map(t => <option key={t}>{t}</option>)}</select></div>
        <div><FieldLabel>Building Type</FieldLabel><select className={inputCls} value={projectInfo.building_type} onChange={set("building_type")}><option value="">Select...</option>{BUILDING_TYPES.map(t => <option key={t}>{t}</option>)}</select></div>
      </div>

      <SectionDivider title="Contractor & Architect" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
        <div><FieldLabel>General Contractor</FieldLabel><input className={inputCls} value={projectInfo.gc_name} onChange={set("gc_name")} placeholder="GC name" /></div>
        <div><FieldLabel>GC Contact</FieldLabel><input className={inputCls} value={projectInfo.gc_contact} onChange={set("gc_contact")} placeholder="Contact person" /></div>
        <div><FieldLabel>Architect</FieldLabel><input className={inputCls} value={projectInfo.architect_name} onChange={set("architect_name")} placeholder="Architect firm" /></div>
        <div><FieldLabel>Architect Contact</FieldLabel><input className={inputCls} value={projectInfo.architect_contact} onChange={set("architect_contact")} placeholder="Contact person" /></div>
      </div>

      <SectionDivider title="Bid Requirements" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
        <div><FieldLabel>Bid Due Date</FieldLabel><input type="date" className={inputCls} value={projectInfo.bid_date} onChange={set("bid_date")} /></div>
        <div><FieldLabel>Bid Validity (Days)</FieldLabel><input type="number" className={inputCls} value={projectInfo.bid_validity_days} onChange={e => setState(s => ({ ...s, projectInfo: { ...s.projectInfo, bid_validity_days: parseInt(e.target.value) || 30 } }))} /></div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
        <Toggle checked={projectInfo.bond_required} onChange={setBool("bond_required")} label="Bond Required" />
        <Toggle checked={projectInfo.prevailing_wage} onChange={setBool("prevailing_wage")} label="Prevailing Wage" />
        <Toggle checked={projectInfo.union_labor} onChange={setBool("union_labor")} label="Union Labor" />
        <Toggle checked={projectInfo.liquidated_damages} onChange={setBool("liquidated_damages")} label="Liquidated Damages" />
      </div>

      {(projectInfo.bond_required || projectInfo.prevailing_wage || projectInfo.union_labor || projectInfo.liquidated_damages) && (
        <div className="mt-4 space-y-4">
          {projectInfo.bond_required && (
            <div className="p-4 rounded-xl border border-blue-100 bg-blue-50/50">
              <div className="flex items-center gap-2 mb-3">
                <Shield size={14} className="text-blue-600" />
                <span className="text-xs font-bold text-blue-800 uppercase tracking-wider">Bond Strategy</span>
              </div>
              <p className="text-[11px] text-blue-600/70 mb-3">Applied as a percentage of (Direct Costs + Overhead + Insurance). Typical range: 1–3%.</p>
              <div className="max-w-xs">
                <FieldLabel>Bond Rate (%)</FieldLabel>
                <input type="number" step="0.1" min="0" max="10" className={inputCls} value={projectInfo.bond_rate} onChange={e => setState(s => ({ ...s, projectInfo: { ...s.projectInfo, bond_rate: parseFloat(e.target.value) || 0 } }))} />
              </div>
            </div>
          )}

          {projectInfo.prevailing_wage && (
            <div className="p-4 rounded-xl border border-amber-100 bg-amber-50/50">
              <div className="flex items-center gap-2 mb-3">
                <DollarSign size={14} className="text-amber-600" />
                <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">Prevailing Wage Strategy</span>
              </div>
              <p className="text-[11px] text-amber-600/70 mb-3">Multiplier applied to all labor rates (shop, finish, field). Government/public projects typically require 1.25x–1.50x base rates.</p>
              <div className="max-w-xs">
                <FieldLabel>Labor Rate Multiplier</FieldLabel>
                <input type="number" step="0.05" min="1" max="3" className={inputCls} value={projectInfo.prevailing_wage_multiplier} onChange={e => setState(s => ({ ...s, projectInfo: { ...s.projectInfo, prevailing_wage_multiplier: parseFloat(e.target.value) || 1.35 } }))} />
                <p className="text-[10px] text-gray-400 mt-1">e.g. 1.35 = 35% increase on base labor rates</p>
              </div>
            </div>
          )}

          {projectInfo.union_labor && (
            <div className="p-4 rounded-xl border border-violet-100 bg-violet-50/50">
              <div className="flex items-center gap-2 mb-3">
                <Hammer size={14} className="text-violet-600" />
                <span className="text-xs font-bold text-violet-800 uppercase tracking-wider">Union Labor Strategy</span>
              </div>
              <p className="text-[11px] text-violet-600/70 mb-3">Union rates include a wage multiplier and mandatory benefit contributions (health, pension, training funds).</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <FieldLabel>Wage Rate Multiplier</FieldLabel>
                  <input type="number" step="0.05" min="1" max="3" className={inputCls} value={projectInfo.union_labor_multiplier} onChange={e => setState(s => ({ ...s, projectInfo: { ...s.projectInfo, union_labor_multiplier: parseFloat(e.target.value) || 1.25 } }))} />
                  <p className="text-[10px] text-gray-400 mt-1">e.g. 1.25 = 25% above base wage</p>
                </div>
                <div>
                  <FieldLabel>Benefits & Contributions (%)</FieldLabel>
                  <input type="number" step="1" min="0" max="100" className={inputCls} value={projectInfo.union_benefits_pct} onChange={e => setState(s => ({ ...s, projectInfo: { ...s.projectInfo, union_benefits_pct: parseFloat(e.target.value) || 0 } }))} />
                  <p className="text-[10px] text-gray-400 mt-1">Health, pension, training — typically 30–40%</p>
                </div>
              </div>
            </div>
          )}

          {projectInfo.liquidated_damages && (
            <div className="p-4 rounded-xl border border-red-100 bg-red-50/50">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle size={14} className="text-red-600" />
                <span className="text-xs font-bold text-red-800 uppercase tracking-wider">Liquidated Damages Strategy</span>
              </div>
              <p className="text-[11px] text-red-600/70 mb-3">Daily penalty for late completion. Include estimated risk days in your bid to cover potential exposure.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <FieldLabel>Penalty Per Day ($)</FieldLabel>
                  <input type="number" step="50" min="0" className={inputCls} value={projectInfo.liquidated_damages_per_day} onChange={e => setState(s => ({ ...s, projectInfo: { ...s.projectInfo, liquidated_damages_per_day: parseFloat(e.target.value) || 0 } }))} />
                  <p className="text-[10px] text-gray-400 mt-1">Contract-specified daily rate</p>
                </div>
                <div>
                  <FieldLabel>Risk Days to Cover</FieldLabel>
                  <input type="number" step="1" min="0" max="365" className={inputCls} value={projectInfo.liquidated_damages_days} onChange={e => setState(s => ({ ...s, projectInfo: { ...s.projectInfo, liquidated_damages_days: parseInt(e.target.value) || 0 } }))} />
                  <p className="text-[10px] text-gray-400 mt-1">Estimated delay days to include in bid</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <SectionDivider title="Scope Definition" />
      <div className="mt-4">
        <FieldLabel>Scope Inclusions</FieldLabel>
        <div className="flex flex-wrap gap-2 mt-1">
          {SCOPE_OPTIONS.map(s => {
            const active = projectInfo.scope_inclusions.includes(s);
            return (
              <button key={s} onClick={() => toggleScope(s)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all
                  ${active ? "bg-[#0a200a] text-white border-[#0a200a]" : "bg-white text-gray-500 border-gray-200 hover:border-[#0a200a]/40"}`}>
                {active && <CheckCircle2 size={10} className="inline mr-1 -mt-0.5" />}{s}
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-4"><FieldLabel>Scope Exclusions</FieldLabel><input className={inputCls} value={projectInfo.scope_exclusions} onChange={set("scope_exclusions")} placeholder="e.g. FF&E, appliances, stone countertops" /></div>

      <div className="mt-6">
        <button onClick={() => setShowOptional(!showOptional)} className="flex items-center gap-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest hover:text-[#0a200a] transition-colors">
          <ChevronDown size={14} className={`transition-transform ${showOptional ? "rotate-180" : ""}`} /> Schedule & Location Details
        </button>
        {showOptional && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-100">
            <div><FieldLabel>City</FieldLabel><input className={inputCls} value={projectInfo.project_location_city} onChange={set("project_location_city")} placeholder="City" /></div>
            <div><FieldLabel>State</FieldLabel><select className={inputCls} value={projectInfo.project_location_state} onChange={set("project_location_state")}><option value="">Select...</option>{US_STATES.map(s => <option key={s}>{s}</option>)}</select></div>
            <div><FieldLabel>Construction Start</FieldLabel><input type="date" className={inputCls} value={projectInfo.construction_start_date} onChange={set("construction_start_date")} /></div>
            <div><FieldLabel>Millwork Installation Date</FieldLabel><input type="date" className={inputCls} value={projectInfo.installation_date} onChange={set("installation_date")} /></div>
            <div className="sm:col-span-2"><FieldLabel>Notes</FieldLabel><textarea className={inputCls} rows={2} value={projectInfo.notes} onChange={set("notes")} placeholder="Any special notes for the bid..." /></div>
            <div className="sm:col-span-2">
              <FieldLabel>AI Prompt — Custom Instructions</FieldLabel>
              <textarea className={inputCls} rows={2} value={projectInfo.user_prompt} onChange={set("user_prompt")}
                placeholder="Guide the AI: e.g. 'Use premium-grade pricing for all countertops', 'Assume solid wood doors throughout', 'Include alternate pricing for laminate vs. veneer'..." />
              <p className="text-xs text-gray-400 mt-1">Optional — steer AI pricing, materials, or scope assumptions</p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-8 flex justify-end">
        <button disabled={!canContinue} onClick={() => setState(s => ({ ...s, step: 2 }))}
          className="flex items-center gap-2 px-8 py-3 bg-[#C9A84C] text-[#0a200a] rounded-lg font-bold text-sm hover:bg-[#C9A84C]/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm">
          Upload Drawings <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

const PROMPT_EXAMPLES = [
  "I need a bid for a 3,500 SF dental office with 8 operatories, each with upper cabinets and base cabinets with Corian countertops. Reception desk with transaction counter, break room cabinets, and sterilization room casework. All maple plywood, paint grade.",
  "Price out crown moulding and base trim for a 12-story hotel — 250 rooms with 18 LF base and 18 LF crown each, plus corridors at 400 LF per floor. MDF paint grade.",
  "Custom walnut paneling for a law firm boardroom, 20'x30' room, 9' ceiling, full-height panels on 3 walls with integrated AV niche and built-in credenza. Stain & lacquer finish.",
  "Kitchen remodel: 22 LF base cabinets, 18 LF uppers, island 4'x8' with waterfall quartz countertop, pantry tower, appliance garage. Shaker style, maple, painted white.",
];

function Step2Upload({ state, setState, onAnalyse, onPromptAnalyse }: {
  state: WizardState; setState: React.Dispatch<React.SetStateAction<WizardState>>; onAnalyse: () => void; onPromptAnalyse: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const addFiles = (fileList: FileList) => {
    const pdfs = Array.from(fileList).filter(f => f.type === "application/pdf" || f.name.endsWith(".pdf"));
    if (!pdfs.length) return;
    setState(s => {
      const existing = new Set(s.files.map(f => f.name));
      const fresh = pdfs.filter(f => !existing.has(f.name));
      return { ...s, files: [...s.files, ...fresh] };
    });
  };
  const removeFile = (name: string) => setState(s => ({ ...s, files: s.files.filter(f => f.name !== name) }));
  const onDrop = useCallback((e: React.DragEvent) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }, []);
  const hasLinked = state.linkedFiles.length > 0;
  const canContinueUpload = state.files.length > 0 || hasLinked;
  const canContinuePrompt = state.promptText.trim().length >= 20;

  const mode = state.inputMode;
  const setMode = (m: "upload" | "prompt") => setState(s => ({ ...s, inputMode: m }));

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#0a200a] mb-4">
          {mode === "upload" ? <Upload size={26} className="text-[#C9A84C]" /> : <Sparkles size={26} className="text-[#C9A84C]" />}
        </div>
        <h2 className="text-2xl font-bold text-[#0a200a]">
          {mode === "upload" ? "Upload Construction Documents" : "Describe Your Scope"}
        </h2>
        <p className="text-gray-500 mt-1 text-sm">
          {mode === "upload" ? "Upload the complete drawing set for AI scope extraction." : "Describe your millwork scope and the AI will build a complete estimate."}
        </p>
      </div>

      <div className="flex bg-gray-100 rounded-xl p-1 mb-8">
        <button onClick={() => setMode("upload")}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-semibold transition-all ${mode === "upload" ? "bg-white text-[#0a200a] shadow-sm" : "text-gray-400 hover:text-gray-600"}`}>
          <Upload size={16} /> Upload Drawings
        </button>
        <button onClick={() => setMode("prompt")}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-semibold transition-all ${mode === "prompt" ? "bg-white text-[#0a200a] shadow-sm" : "text-gray-400 hover:text-gray-600"}`}>
          <MessageSquare size={16} /> Describe with AI
        </button>
      </div>

      {mode === "upload" && (
        <>
          {hasLinked && (
            <div className="mb-6 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2"><Link2 size={14} className="text-emerald-600" /><span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">Files from Linked Project ({state.linkedFiles.length})</span></div>
              <div className="flex flex-wrap gap-1.5">{state.linkedFiles.map(f => <span key={f.name} className="inline-flex items-center gap-1 px-2 py-1 text-[10px] bg-white text-emerald-700 border border-emerald-200 rounded font-medium"><FileText size={10} /> {f.name}</span>)}</div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <div className="border border-[#0a200a]/20 rounded-xl p-4 bg-[#0a200a]/[0.02]">
              <div className="flex items-center gap-2 mb-3"><div className="w-5 h-5 rounded-full bg-[#0a200a] flex items-center justify-center"><span className="text-white text-[9px] font-black">!</span></div><span className="text-[10px] font-bold text-[#0a200a] uppercase tracking-wider">Essential for Bidding</span></div>
              <ul className="space-y-2">{ESSENTIAL_FILES.map(ft => <li key={ft.label} className="flex items-start gap-2"><CheckCircle2 size={13} className="text-[#0a200a] mt-0.5 shrink-0" /><div><p className="text-xs font-semibold text-[#0a200a]">{ft.label}</p><p className="text-[10px] text-gray-400">{ft.desc}</p></div></li>)}</ul>
            </div>
            <div className="border border-gray-200 rounded-xl p-4 bg-gray-50/50">
              <div className="flex items-center gap-2 mb-3"><div className="w-5 h-5 rounded-full bg-gray-300 flex items-center justify-center"><span className="text-white text-[9px] font-black">+</span></div><span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Recommended</span></div>
              <ul className="space-y-2">{RECOMMENDED_FILES.map(ft => <li key={ft.label} className="flex items-start gap-2"><div className="w-3 h-3 rounded-full border border-gray-300 mt-0.5 shrink-0" /><div><p className="text-xs font-medium text-gray-600">{ft.label}</p><p className="text-[10px] text-gray-400">{ft.desc}</p></div></li>)}</ul>
            </div>
          </div>

          <div onDragOver={e => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all ${dragging ? "border-[#C9A84C] bg-[#C9A84C]/5" : "border-gray-200 hover:border-[#0a200a]/40 hover:bg-gray-50"}`}>
            <input ref={inputRef} type="file" accept=".pdf" multiple hidden onChange={e => e.target.files && addFiles(e.target.files)} />
            <div className="flex flex-col items-center gap-3">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${dragging ? "bg-[#C9A84C]/20" : "bg-gray-100"}`}><Upload size={22} className={dragging ? "text-[#C9A84C]" : "text-gray-400"} /></div>
              <div><p className="font-semibold text-[#0a200a] text-sm">Drag & drop PDFs here</p><p className="text-gray-400 text-xs mt-0.5">or click to browse</p></div>
              <span className="px-3 py-1 bg-[#0a200a] text-white text-xs rounded-full font-medium">Select Files</span>
            </div>
          </div>

          {state.files.length > 0 && (
            <div className="mt-4 space-y-2">
              <p className="text-xs font-semibold text-[#0a200a] uppercase tracking-widest">{state.files.length} file{state.files.length > 1 ? "s" : ""}</p>
              {state.files.map(f => (
                <div key={f.name} className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3 border border-gray-100">
                  <div className="flex items-center gap-3"><FileText size={16} className="text-[#C9A84C]" /><span className="text-sm text-[#0a200a] font-medium truncate max-w-[280px]">{f.name}</span></div>
                  <div className="flex items-center gap-3"><span className="text-xs text-gray-400">{(f.size / 1024 / 1024).toFixed(1)} MB</span><button onClick={e => { e.stopPropagation(); removeFile(f.name); }} className="text-gray-300 hover:text-red-400"><X size={14} /></button></div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {mode === "prompt" && (
        <>
          <div className="mb-5">
            <label className="block text-[10px] font-bold text-[#0a200a] uppercase tracking-[0.15em] mb-2">
              Describe your millwork scope, ask a question, or paste a scope of work
            </label>
            <div className="relative">
              <textarea
                ref={textareaRef}
                value={state.promptText}
                onChange={e => setState(s => ({ ...s, promptText: e.target.value }))}
                placeholder="Example: I need a bid for a dental office with 8 operatories, each with upper and base cabinets with Corian counters..."
                rows={8}
                className="w-full border border-gray-200 rounded-xl px-4 py-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9A84C] focus:border-transparent bg-white resize-none leading-relaxed"
              />
              <div className="absolute bottom-3 right-3 text-[10px] text-gray-300">
                {state.promptText.length} chars {state.promptText.length < 20 && "· min 20"}
              </div>
            </div>
          </div>

          <div className="mb-6">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-3">Try an example</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PROMPT_EXAMPLES.map((ex, i) => (
                <button key={i} onClick={() => { setState(s => ({ ...s, promptText: ex })); textareaRef.current?.focus(); }}
                  className="text-left p-3 border border-gray-100 rounded-lg hover:border-[#C9A84C]/40 hover:bg-[#C9A84C]/5 transition-all group">
                  <p className="text-[11px] text-gray-500 group-hover:text-[#0a200a] line-clamp-2 leading-relaxed">{ex}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#0a200a]/[0.03] border border-[#0a200a]/10 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <Sparkles size={16} className="text-[#C9A84C] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-[#0a200a] mb-1">What can you describe?</p>
                <ul className="text-[11px] text-gray-500 space-y-1">
                  <li>- Full project scope: room-by-room millwork descriptions</li>
                  <li>- Specific items: "Price 50 LF of custom crown moulding in cherry"</li>
                  <li>- Paste a written scope of work or specification narrative</li>
                  <li>- Ask anything: "How much does a 10-room hotel vanity package cost?"</li>
                  <li>- Quick estimates: "Budget number for 200 LF of base cabinets"</li>
                </ul>
              </div>
            </div>
          </div>
        </>
      )}

      <div className="mt-8 flex justify-between">
        <button onClick={() => setState(s => ({ ...s, step: 1 }))} className="flex items-center gap-2 px-6 py-3 text-gray-500 hover:text-[#0a200a] text-sm font-medium"><ChevronLeft size={16} /> Back</button>
        {mode === "upload" ? (
          <button disabled={!canContinueUpload} onClick={onAnalyse}
            className="flex items-center gap-2 px-8 py-3 bg-[#C9A84C] text-[#0a200a] rounded-lg font-bold text-sm hover:bg-[#C9A84C]/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm">
            <Cpu size={16} /> Extract Scope & Takeoff
          </button>
        ) : (
          <button disabled={!canContinuePrompt} onClick={onPromptAnalyse}
            className="flex items-center gap-2 px-8 py-3 bg-[#C9A84C] text-[#0a200a] rounded-lg font-bold text-sm hover:bg-[#C9A84C]/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm">
            <Send size={16} /> Generate Estimate
          </button>
        )}
      </div>
    </div>
  );
}

function Step3Analysis({ state, setState }: { state: WizardState; setState: React.Dispatch<React.SetStateAction<WizardState>> }) {
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef(Date.now());

  useEffect(() => {
    startRef.current = Date.now();
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startRef.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, []);

  const phases = [
    { key: "upload", label: "Uploading drawings to AI engine", min: 0, max: 15 },
    { key: "specs", label: "Reading Division 06 specifications", min: 15, max: 30 },
    { key: "zones", label: "Walking through plans for millwork zones", min: 30, max: 45 },
    { key: "elevations", label: "Pulling elevations & cross-referencing details", min: 45, max: 55 },
    { key: "scope", label: "Building scope of work tree", min: 55, max: 65 },
    { key: "takeoff", label: "Running quantity takeoff", min: 65, max: 75 },
    { key: "hardware", label: "Extracting hardware schedule", min: 75, max: 82 },
    { key: "exclusions", label: "Identifying exclusions & alternates", min: 82, max: 88 },
    { key: "parsing", label: "Parsing and validating scope data", min: 88, max: 95 },
    { key: "finalizing", label: "Finalizing extraction", min: 95, max: 100 },
  ];

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  if (state.error) {
    const isPdfError = state.error.toLowerCase().includes("could not process pdf") || state.error.toLowerCase().includes("pdf");
    return (
      <div className="max-w-lg mx-auto text-center">
        <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4"><AlertCircle size={30} className="text-red-500" /></div>
        <h2 className="text-xl font-bold text-[#0a200a] mb-2">Analysis Failed</h2>
        <p className="text-gray-500 text-sm mb-4">{isPdfError
          ? "The AI could not read the uploaded PDF. This usually means the file is scanned/image-only, password-protected, or corrupted."
          : state.error}</p>
        {isPdfError && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 text-left">
            <p className="text-xs font-bold text-amber-700 mb-2">Tips for successful analysis:</p>
            <ul className="text-[11px] text-amber-800 space-y-1">
              <li>- Use text-based (vector) PDFs, not scanned images</li>
              <li>- Ensure PDFs are not password-protected</li>
              <li>- Try re-exporting from your CAD or Bluebeam</li>
              <li>- Keep individual files under 50 MB</li>
            </ul>
          </div>
        )}
        <button onClick={() => setState(s => ({ ...s, step: 2, error: "", progress: 0, currentStep: "", jobId: "" }))}
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#C9A84C] text-[#0a200a] rounded-lg font-bold text-sm hover:bg-[#C9A84C]/90 transition-all">
          <ChevronLeft size={16} /> Try Again with Different Files
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-[#0a200a] mb-4 relative">
          <Hammer size={36} className="text-[#C9A84C] animate-pulse" />
          <div className="absolute inset-0 rounded-full border-2 border-[#C9A84C]/20 animate-ping" style={{ animationDuration: "2s" }} />
        </div>
        <h2 className="text-2xl font-bold text-[#0a200a] mb-1">AI Scope Extraction in Progress</h2>
        <p className="text-gray-400 text-xs">Senior estimator walkthrough — every item identified, quantified, and priced</p>
      </div>

      <div className="w-full bg-gray-100 rounded-full h-4 mb-2 overflow-hidden shadow-inner">
        <div className="h-full bg-gradient-to-r from-[#0a3d0a] via-[#0d330d] to-[#C9A84C] rounded-full transition-all duration-700 ease-out relative"
          style={{ width: `${Math.max(state.progress, 2)}%` }}>
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse" />
        </div>
      </div>
      <div className="flex justify-between items-center mb-6 px-1">
        <span className="text-xs font-bold text-[#0a200a]">{state.progress}%</span>
        <span className="text-xs text-gray-400 font-mono">{formatTime(elapsed)} elapsed</span>
      </div>

      <div className="bg-gray-50 rounded-xl border border-gray-100 p-4 space-y-1">
        {phases.map((phase) => {
          const done = state.progress >= phase.max;
          const active = state.progress >= phase.min && state.progress < phase.max;
          const pending = state.progress < phase.min;
          return (
            <div key={phase.key} className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-300
              ${active ? "bg-[#0a200a]/5 border border-[#C9A84C]/20" : ""}`}>
              <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center">
                {done && <CheckCircle2 size={16} className="text-emerald-500" />}
                {active && <div className="w-3 h-3 rounded-full bg-[#C9A84C] animate-pulse" />}
                {pending && <div className="w-2.5 h-2.5 rounded-full bg-gray-300" />}
              </div>
              <span className={`text-sm transition-colors duration-300
                ${done ? "text-emerald-600 font-medium" : active ? "text-[#0a200a] font-semibold" : "text-gray-400"}`}>
                {phase.label}
              </span>
              {active && <div className="ml-auto"><div className="flex gap-0.5">{[0,1,2].map(i => (
                <div key={i} className="w-1 h-3 bg-[#C9A84C] rounded-full animate-bounce" style={{ animationDelay: `${i * 150}ms` }} />
              ))}</div></div>}
              {done && <span className="ml-auto text-[10px] text-emerald-500 font-medium">Done</span>}
            </div>
          );
        })}
      </div>

      <p className="text-center text-[11px] text-gray-400 mt-4">
        Typical analysis: 30–60 seconds depending on drawing complexity
      </p>
    </div>
  );
}

interface ParamDef {
  key: keyof BidSettings;
  label: string;
  formula: string;
  description: string;
  defaultVal: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  typical: string;
}

const PARAM_REGISTRY: { category: string; color: string; icon: string; params: ParamDef[] }[] = [
  {
    category: "Labor Rates",
    color: "blue",
    icon: "wrench",
    params: [
      { key: "labor_rate_shop", label: "Shop Labor Rate", formula: "Shop Hours x Rate = Shop Labor Cost", description: "Hourly rate for in-shop fabrication work including CNC, assembly, sanding, and preparation. Based on local carpenter wage + shop overhead.", defaultVal: 48, min: 20, max: 150, step: 1, unit: "$/hr", typical: "$35-$75/hr" },
      { key: "labor_rate_finish", label: "Finish Labor Rate", formula: "Finish Hours x Rate = Finish Labor Cost", description: "Hourly rate for finishing operations: staining, lacquering, painting, UV coating, and quality inspection.", defaultVal: 42, min: 20, max: 150, step: 1, unit: "$/hr", typical: "$30-$65/hr" },
      { key: "labor_rate_field", label: "Field/Install Rate", formula: "Install Hours x Rate = Field Labor Cost", description: "Hourly rate for on-site installation including travel, site conditions premium, and field modifications.", defaultVal: 55, min: 25, max: 200, step: 1, unit: "$/hr", typical: "$45-$95/hr" },
      { key: "labor_burden_pct", label: "Labor Burden", formula: "Total Labor x (Burden% / 100) = Burden Cost", description: "Employer-paid taxes and insurance on labor: FICA (7.65%), Workers Comp (5-15%), State Unemployment (2-4%), health insurance contributions.", defaultVal: 32, min: 0, max: 60, step: 0.5, unit: "%", typical: "25-40%" },
      { key: "overtime_multiplier", label: "Overtime Multiplier", formula: "Base Rate x Multiplier = OT Rate (reference only — not auto-applied)", description: "Reference multiplier for overtime labor when accelerated schedule is required. Standard OT is 1.5x; double-time is 2.0x. Not applied automatically — use for schedule risk planning and manual rate adjustments.", defaultVal: 1.5, min: 1.0, max: 3.0, step: 0.1, unit: "x", typical: "1.5x-2.0x" },
    ],
  },
  {
    category: "Material & Production",
    color: "emerald",
    icon: "package",
    params: [
      { key: "waste_factor_pct", label: "Material Waste Factor", formula: "Quantity x (1 + Waste%/100) = Adjusted Qty", description: "Additional material to account for cutting waste, defects, damage in transit, and field modifications. AWI standard ranges 8-15%.", defaultVal: 10, min: 0, max: 30, step: 0.5, unit: "%", typical: "8-15%" },
      { key: "delivery_pct", label: "Delivery & Freight", formula: "(Material + Hardware + Subcontract) x Delivery% / 100", description: "Transportation cost as percentage of material subtotal. Includes trucking, loading/unloading, site delivery logistics, and protection during transit.", defaultVal: 3, min: 0, max: 15, step: 0.5, unit: "%", typical: "2-5%" },
      { key: "fuel_surcharge_pct", label: "Fuel Surcharge", formula: "Delivery Cost x Fuel% / 100", description: "Additional fuel cost applied on top of delivery charges. Fluctuates with diesel prices. Common on projects with long haul distances.", defaultVal: 0, min: 0, max: 25, step: 0.5, unit: "%", typical: "0-10%" },
      { key: "small_tools_pct", label: "Small Tools & Consumables", formula: "Total Labor x SmallTools% / 100", description: "Blades, bits, sandpaper, adhesives, fasteners, caulk, touch-up materials, and disposable tools consumed during fabrication and installation.", defaultVal: 2, min: 0, max: 10, step: 0.5, unit: "%", typical: "1-3%" },
      { key: "sales_tax_pct", label: "Sales / Use Tax", formula: "Direct Material x SalesTax% / 100", description: "State and local sales or use tax on materials. Varies by jurisdiction. Some states exempt materials for commercial construction; verify with your accountant.", defaultVal: 0, min: 0, max: 15, step: 0.25, unit: "%", typical: "0-10% (varies by state)" },
    ],
  },
  {
    category: "Indirect Costs",
    color: "violet",
    icon: "building",
    params: [
      { key: "overhead_pct", label: "Overhead / G&A", formula: "Total Direct Cost x Overhead% / 100", description: "General & Administrative expenses: rent, utilities, office staff, accounting, legal, IT, vehicle fleet, shop maintenance, and corporate overhead.", defaultVal: 15, min: 0, max: 40, step: 0.5, unit: "%", typical: "10-25%" },
      { key: "insurance_pct", label: "General Liability Insurance", formula: "Total Direct Cost x Insurance% / 100", description: "General liability (GL), umbrella policy, professional liability, and auto insurance allocated to the project. Rate depends on your experience modifier (EMR).", defaultVal: 4, min: 0, max: 15, step: 0.5, unit: "%", typical: "3-8%" },
      { key: "supervision_pct", label: "Supervision / Project Mgmt", formula: "Total Labor x Supervision% / 100", description: "Dedicated project manager, site superintendent, and foreman time allocated to this project. Includes scheduling, coordination, and quality control oversight.", defaultVal: 5, min: 0, max: 20, step: 0.5, unit: "%", typical: "3-8%" },
      { key: "permit_fees_pct", label: "Permit & Inspection Fees", formula: "Total Direct Cost x Permit% / 100", description: "Building permits, plan review fees, fire marshal inspections, and specialty permits required by the jurisdiction. Some are flat fees converted to percentage.", defaultVal: 0, min: 0, max: 5, step: 0.1, unit: "%", typical: "0.5-2%" },
    ],
  },
  {
    category: "Markup & Profit",
    color: "amber",
    icon: "trending",
    params: [
      { key: "profit_pct", label: "Profit Margin", formula: "Subtotal Before Markup x Profit% / 100", description: "Net profit target after all costs. Competitive millwork bids typically 8-12%. Higher for specialty/custom work. Adjust based on market conditions and competition.", defaultVal: 10, min: 0, max: 30, step: 0.5, unit: "%", typical: "8-15%" },
      { key: "contingency_pct", label: "Contingency", formula: "Subtotal Before Markup x Contingency% / 100", description: "Risk buffer for unforeseen conditions: scope gaps, field modifications, design changes, coordination issues, and material price fluctuations during project.", defaultVal: 5, min: 0, max: 20, step: 0.5, unit: "%", typical: "3-10%" },
      { key: "escalation_pct", label: "Price Escalation", formula: "Subtotal Before Markup x Escalation% / 100", description: "Material and labor price increases expected between bid date and installation. Critical for projects with long lead times (6-18 months). Based on PPI index trends.", defaultVal: 0, min: 0, max: 20, step: 0.5, unit: "%", typical: "0-8% (based on project timeline)" },
      { key: "design_fee_pct", label: "Design / Engineering Fee", formula: "Subtotal Before Markup x Design% / 100", description: "Shop drawing preparation, engineering calculations, design-build coordination, and value engineering services. Higher for complex architectural millwork.", defaultVal: 0, min: 0, max: 15, step: 0.5, unit: "%", typical: "3-8% (design-build projects)" },
    ],
  },
];

const COLOR_MAP: Record<string, { bg: string; border: string; text: string; accent: string; badge: string }> = {
  blue: { bg: "bg-blue-50/50", border: "border-blue-100", text: "text-blue-800", accent: "text-blue-600", badge: "bg-blue-100 text-blue-700" },
  emerald: { bg: "bg-emerald-50/50", border: "border-emerald-100", text: "text-emerald-800", accent: "text-emerald-600", badge: "bg-emerald-100 text-emerald-700" },
  violet: { bg: "bg-violet-50/50", border: "border-violet-100", text: "text-violet-800", accent: "text-violet-600", badge: "bg-violet-100 text-violet-700" },
  amber: { bg: "bg-amber-50/50", border: "border-amber-100", text: "text-amber-800", accent: "text-amber-600", badge: "bg-amber-100 text-amber-700" },
};

const ICON_MAP: Record<string, any> = { wrench: Wrench, package: Package, building: Building2, trending: TrendingUp };

function Step4Pricing({ state, setState, onCalculate }: {
  state: WizardState; setState: React.Dispatch<React.SetStateAction<WizardState>>; onCalculate: () => void;
}) {
  const { settings } = state;
  const itemCount = state.extracted?.items?.length || 0;
  const hwCount = state.extracted?.hardware?.length || 0;
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const pricingInputRef = useRef<HTMLInputElement>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [showResetModal, setShowResetModal] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpError, setOtpError] = useState("");

  const setN = (field: keyof BidSettings) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setState(s => ({ ...s, settings: { ...s.settings, [field]: parseFloat(e.target.value) || 0 } }));
  const setS = (field: keyof BidSettings) => (e: React.ChangeEvent<HTMLSelectElement>) =>
    setState(s => ({ ...s, settings: { ...s.settings, [field]: e.target.value } }));

  const handlePricingUpload = async (file: File) => {
    setUploading(true);
    setUploadError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`${BASE_URL}/api/bid/upload-pricing-db`, {
        method: "POST", body: fd, credentials: "include",
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Upload failed");
      setState(s => ({
        ...s,
        pricingDb: {
          pricingDbId: data.pricingDbId,
          filename: data.filename,
          total_entries: data.total_entries,
          sample: data.sample || [],
        },
      }));
    } catch (err: any) {
      setUploadError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSendOtp = async () => {
    setOtpSending(true);
    setOtpError("");
    try {
      const res = await fetch(`${BASE_URL}/api/bid/reset-defaults/send-otp`, {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send code");
      setOtpSent(true);
    } catch (err: any) {
      setOtpError(err.message);
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtp = async () => {
    setOtpVerifying(true);
    setOtpError("");
    try {
      const res = await fetch(`${BASE_URL}/api/bid/reset-defaults/verify-otp`, {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: otpCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Verification failed");
      if (data.defaults) {
        setState(s => ({ ...s, settings: { ...data.defaults } }));
      } else {
        setState(s => ({ ...s, settings: { ...INITIAL_SETTINGS } }));
      }
      setShowResetModal(false);
      setOtpCode("");
      setOtpSent(false);
    } catch (err: any) {
      setOtpError(err.message);
    } finally {
      setOtpVerifying(false);
    }
  };

  const toggleCategory = (cat: string) => setCollapsed(p => ({ ...p, [cat]: !p[cat] }));

  const isModified = (key: keyof BidSettings) => {
    return settings[key] !== INITIAL_SETTINGS[key];
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#0a200a] mb-4"><DollarSign size={26} className="text-[#C9A84C]" /></div>
        <h2 className="text-2xl font-bold text-[#0a200a]">Pricing & Formulation Engine</h2>
        <p className="text-gray-500 mt-1 text-sm">AI extracted {itemCount} line items and {hwCount} hardware items. Each parameter shows its formula — edit values or adjust formulations to match your company rates.</p>
      </div>

      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-6">
        <div className="flex items-center gap-2 mb-1"><CheckCircle2 size={14} className="text-emerald-600" /><span className="text-xs font-bold text-emerald-700">Scope Extraction Complete</span></div>
        <p className="text-[10px] text-emerald-600">{itemCount} items extracted | {hwCount} hardware items | {state.extracted?.exclusions?.length || 0} exclusions | {state.extracted?.clarifications?.length || 0} clarifications</p>
      </div>

      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Settings size={14} className="text-gray-400" />
          <span className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">Formulation Parameters</span>
        </div>
        <button onClick={() => { setShowResetModal(true); setOtpError(""); setOtpCode(""); setOtpSent(false); }}
          className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-all uppercase tracking-wider">
          <AlertTriangle size={11} /> Reset All to Default
        </button>
      </div>

      <div className="bg-gradient-to-r from-[#0a200a]/5 to-[#C9A84C]/5 border border-[#0a200a]/15 rounded-xl p-5 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Database size={16} className="text-[#C9A84C]" />
          <span className="text-xs font-bold text-[#0a200a] uppercase tracking-wider">Company Pricing Database</span>
          <span className="text-[9px] text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full ml-1">Optional</span>
        </div>
        <p className="text-[11px] text-gray-500 mb-3">Upload your own material and pricing database (.xlsx) to override AI-estimated pricing with your company rates.</p>
        {state.pricingDb ? (
          <div className="bg-white border border-emerald-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-600" /><span className="text-xs font-bold text-emerald-700">{state.pricingDb.filename}</span></div>
              <button onClick={() => setState(s => ({ ...s, pricingDb: null }))} className="text-gray-400 hover:text-red-500 transition-colors"><X size={14} /></button>
            </div>
            <p className="text-[10px] text-emerald-600 mb-2">{state.pricingDb.total_entries} pricing entries loaded</p>
            {state.pricingDb.sample.length > 0 && (
              <div className="border-t border-gray-100 pt-2">
                <p className="text-[9px] text-gray-400 uppercase tracking-wider mb-1">Preview</p>
                <div className="space-y-1">{state.pricingDb.sample.map((s, i) => (
                  <div key={i} className="flex justify-between text-[10px]"><span className="text-gray-600 truncate max-w-[200px]">{s.item_name}</span><span className="text-[#0a200a] font-medium">${s.material_unit_cost.toFixed(2)}/{s.unit}</span></div>
                ))}</div>
              </div>
            )}
          </div>
        ) : (
          <div>
            <input ref={pricingInputRef} type="file" accept=".xlsx,.xls" hidden onChange={e => { if (e.target.files?.[0]) handlePricingUpload(e.target.files[0]); e.target.value = ""; }} />
            <button onClick={() => pricingInputRef.current?.click()} disabled={uploading}
              className="flex items-center gap-2 px-4 py-2.5 border-2 border-dashed border-[#0a200a]/20 rounded-lg text-sm text-[#0a200a] font-medium hover:border-[#C9A84C] hover:bg-[#C9A84C]/5 transition-all disabled:opacity-50 w-full justify-center">
              {uploading ? <Loader2 size={14} className="animate-spin" /> : <FileSpreadsheet size={14} className="text-[#C9A84C]" />}
              {uploading ? "Parsing pricing data..." : "Upload Pricing Database (.xlsx)"}
            </button>
            {uploadError && <p className="text-[10px] text-red-500 mt-2">{uploadError}</p>}
            <div className="mt-2 text-[10px] text-gray-400">Expected columns: Item Name, Category, Unit Cost, Unit, Shop Hours, Finish Hours, Install Hours, Hardware Cost</div>
          </div>
        )}
      </div>

      <SectionDivider title="Material & Finish System" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
        <div><FieldLabel>AWI Grade</FieldLabel><select className={inputCls} value={settings.awi_grade} onChange={setS("awi_grade")}>{AWI_GRADES.map(g => <option key={g}>{g}</option>)}</select></div>
        <div><FieldLabel>Primary Material</FieldLabel><select className={inputCls} value={settings.primary_material} onChange={setS("primary_material")}>{MATERIALS.map(m => <option key={m}>{m}</option>)}</select></div>
        <div><FieldLabel>Primary Finish</FieldLabel><select className={inputCls} value={settings.primary_finish} onChange={setS("primary_finish")}>{FINISHES.map(f => <option key={f}>{f}</option>)}</select></div>
      </div>

      <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><FieldLabel>Hardware Tier</FieldLabel><select className={inputCls} value={settings.hardware_tier} onChange={setS("hardware_tier")}>{HARDWARE_TIERS.map(t => <option key={t}>{t}</option>)}</select></div>
      </div>

      {PARAM_REGISTRY.map(group => {
        const colors = COLOR_MAP[group.color];
        const Icon = ICON_MAP[group.icon] || Settings;
        const isOpen = !collapsed[group.category];
        const modifiedCount = group.params.filter(p => isModified(p.key)).length;
        return (
          <div key={group.category} className="mt-6">
            <button onClick={() => toggleCategory(group.category)}
              className={`w-full flex items-center justify-between p-3 rounded-xl border ${colors.border} ${colors.bg} hover:shadow-sm transition-all`}>
              <div className="flex items-center gap-2.5">
                <Icon size={15} className={colors.accent} />
                <span className={`text-xs font-bold uppercase tracking-wider ${colors.text}`}>{group.category}</span>
                <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${colors.badge}`}>{group.params.length} params</span>
                {modifiedCount > 0 && <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold bg-orange-100 text-orange-700">{modifiedCount} modified</span>}
              </div>
              <ChevronDown size={14} className={`text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
            </button>
            {isOpen && (
              <div className="mt-3 space-y-3">
                {group.params.map(p => {
                  const modified = isModified(p.key);
                  return (
                    <div key={p.key} className={`border rounded-xl p-4 transition-all ${modified ? "border-orange-200 bg-orange-50/30" : "border-gray-100 bg-white"}`}>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-bold text-[#0a200a]">{p.label}</span>
                            {modified && <span className="text-[8px] px-1.5 py-0.5 rounded bg-orange-100 text-orange-600 font-bold uppercase">Modified</span>}
                          </div>
                          <div className="flex items-center gap-1.5 mb-2">
                            <Zap size={10} className="text-[#C9A84C] shrink-0" />
                            <code className="text-[10px] font-mono text-[#0a200a]/70 bg-gray-100 px-2 py-0.5 rounded">{p.formula}</code>
                          </div>
                          <p className="text-[11px] text-gray-500 leading-relaxed">{p.description}</p>
                          <div className="flex items-center gap-3 mt-1.5">
                            <span className="text-[9px] text-gray-400">Default: <strong>{p.defaultVal}{p.unit === "$/hr" ? "" : p.unit === "x" ? "x" : p.unit}</strong></span>
                            <span className="text-[9px] text-gray-400">Typical: <strong>{p.typical}</strong></span>
                            <span className="text-[9px] text-gray-400">Range: {p.min}–{p.max}</span>
                          </div>
                        </div>
                        <div className="shrink-0 w-28">
                          <div className="relative">
                            <input type="number" step={p.step} min={p.min} max={p.max}
                              className={`w-full border rounded-lg px-3 py-2.5 text-sm font-bold text-center focus:outline-none focus:ring-2 focus:ring-[#C9A84C] focus:border-transparent ${modified ? "border-orange-300 bg-orange-50" : "border-gray-200 bg-white"}`}
                              value={settings[p.key] as number}
                              onChange={setN(p.key)} />
                            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-gray-400 font-bold pointer-events-none">{p.unit}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      <div className="mt-8 flex justify-between">
        <button onClick={() => setState(s => ({ ...s, step: 2 }))} className="flex items-center gap-2 px-6 py-3 text-gray-500 hover:text-[#0a200a] text-sm font-medium"><ChevronLeft size={16} /> Back</button>
        <button onClick={onCalculate}
          className="flex items-center gap-2 px-8 py-3 bg-[#C9A84C] text-[#0a200a] rounded-lg font-bold text-sm hover:bg-[#C9A84C]/90 transition-all shadow-sm">
          <DollarSign size={16} /> Calculate Bid
        </button>
      </div>

      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setShowResetModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="bg-red-50 border-b border-red-100 p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center"><AlertTriangle size={20} className="text-red-600" /></div>
                <div>
                  <h3 className="text-sm font-bold text-red-800">Reset All Parameters to Default</h3>
                  <p className="text-[11px] text-red-600 mt-0.5">This action requires email verification</p>
                </div>
              </div>
            </div>
            <div className="p-5">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
                <p className="text-[11px] text-amber-800 font-medium">This will reset ALL {PARAM_REGISTRY.reduce((s, g) => s + g.params.length, 0)} pricing parameters back to factory defaults. Any custom rates, multipliers, and formulations you have configured will be permanently lost.</p>
              </div>

              {!otpSent ? (
                <div className="text-center">
                  <p className="text-xs text-gray-500 mb-4">A verification code will be sent to your account email to confirm this reset.</p>
                  <button onClick={handleSendOtp} disabled={otpSending}
                    className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-lg font-bold text-sm hover:bg-red-700 transition-all mx-auto disabled:opacity-50">
                    {otpSending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                    {otpSending ? "Sending Code..." : "Send Verification Code"}
                  </button>
                </div>
              ) : (
                <div>
                  <p className="text-xs text-gray-500 mb-3 text-center">Enter the 6-digit code sent to your email:</p>
                  <input type="text" maxLength={6} placeholder="000000" value={otpCode} onChange={e => setOtpCode(e.target.value.replace(/\D/g, ""))}
                    className="w-full text-center text-2xl font-mono font-bold tracking-[8px] border-2 border-gray-200 rounded-xl px-4 py-4 focus:outline-none focus:ring-2 focus:ring-red-400 focus:border-transparent" />
                  <button onClick={handleVerifyOtp} disabled={otpVerifying || otpCode.length !== 6}
                    className="w-full mt-4 flex items-center justify-center gap-2 px-6 py-3 bg-red-600 text-white rounded-lg font-bold text-sm hover:bg-red-700 transition-all disabled:opacity-50">
                    {otpVerifying ? <Loader2 size={14} className="animate-spin" /> : <Shield size={14} />}
                    {otpVerifying ? "Verifying..." : "Verify & Reset to Defaults"}
                  </button>
                </div>
              )}

              {otpError && <p className="text-[11px] text-red-500 text-center mt-3">{otpError}</p>}
            </div>
            <div className="border-t border-gray-100 p-4 flex justify-end">
              <button onClick={() => setShowResetModal(false)} className="text-xs text-gray-500 hover:text-gray-700 font-medium">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function fmt(n: number): string { return `$${Math.round(n).toLocaleString()}`; }

function Step5Results({ state, onDownload, downloading }: {
  state: WizardState;
  onDownload: (type: string) => void;
  downloading: Record<string, boolean>;
}) {
  const r = state.bidResult;
  const m = state.bidMeta;
  const cb = r?.cost_buildup;
  if (!r || !m || !cb) return null;

  const riskColor = m.risk_score === "Very High" || m.risk_score === "High"
    ? "text-red-700 bg-red-50 border-red-200"
    : m.risk_score === "Medium"
    ? "text-amber-700 bg-amber-50 border-amber-200"
    : "text-emerald-700 bg-emerald-50 border-emerald-200";

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-[#0a200a]">Bid Summary</h2>
          <p className="text-sm text-gray-500">{m.project_name} — {m.bid_number} — {m.date_prepared}</p>
        </div>
      </div>

      <div className="bg-[#0a200a] rounded-2xl p-6 mb-6 text-center">
        <p className="text-xs text-gray-400 uppercase tracking-widest mb-1">Base Bid Amount</p>
        <p className="text-4xl font-black text-[#C9A84C]">{m.bid_amount}</p>
        <p className="text-xs text-gray-400 mt-2">{m.total_line_items} items | {m.total_rooms} rooms | {m.awi_grade} Grade</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div className="rounded-xl border border-gray-200 p-3 text-center bg-white"><p className="text-lg font-black text-[#0a200a]">{fmt(cb.total_direct)}</p><p className="text-[10px] text-gray-500">Direct Costs</p></div>
        <div className="rounded-xl border border-gray-200 p-3 text-center bg-white"><p className="text-lg font-black text-[#0a200a]">{Math.round(m.total_shop_hours + (r.scope_summary?.total_finish_hours || 0))}h</p><p className="text-[10px] text-gray-500">Shop + Finish Hours</p></div>
        <div className="rounded-xl border border-gray-200 p-3 text-center bg-white"><p className="text-lg font-black text-[#0a200a]">{Math.round(m.total_install_hours)}h</p><p className="text-[10px] text-gray-500">Install Hours</p></div>
        <div className={`rounded-xl border p-3 text-center ${riskColor}`}><p className="text-lg font-black">{m.risk_score}</p><p className="text-[10px] opacity-80">Risk Score</p></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="text-sm font-bold text-[#0a200a] uppercase tracking-widest mb-3 flex items-center gap-2"><DollarSign size={14} className="text-[#C9A84C]" /> Cost Buildup</h3>
          <div className="space-y-1.5">
            {[["Material", cb.direct_material], ["Hardware", cb.direct_hardware], ["Subcontract", cb.direct_subcontract],
              ["Shop Labor", cb.direct_shop_labor], ["Finish Labor", cb.direct_finish_labor], ["Field Labor", cb.direct_field_labor],
              ["Delivery", cb.direct_delivery]].map(([l, v]) => (
              <div key={l as string} className="flex justify-between text-xs"><span className="text-gray-500">{l}</span><span className="text-[#0a200a] font-medium">{fmt(v as number)}</span></div>
            ))}
            <div className="border-t border-gray-200 pt-1.5 flex justify-between text-xs font-bold"><span className="text-[#0a200a]">Total Direct</span><span>{fmt(cb.total_direct)}</span></div>
            <div className="flex justify-between text-xs"><span className="text-gray-400">Overhead</span><span className="text-gray-600">{fmt(cb.indirect_overhead)}</span></div>
            <div className="flex justify-between text-xs"><span className="text-gray-400">Insurance</span><span className="text-gray-600">{fmt(cb.indirect_insurance)}</span></div>
            {cb.indirect_bond > 0 && <div className="flex justify-between text-xs"><span className="text-gray-400">Bond</span><span className="text-gray-600">{fmt(cb.indirect_bond)}</span></div>}
            {cb.indirect_prevailing_wage > 0 && <div className="flex justify-between text-xs"><span className="text-amber-500">Prevailing Wage</span><span className="text-gray-600">{fmt(cb.indirect_prevailing_wage)}</span></div>}
            {cb.indirect_union_labor > 0 && <div className="flex justify-between text-xs"><span className="text-violet-500">Union Labor</span><span className="text-gray-600">{fmt(cb.indirect_union_labor)}</span></div>}
            {cb.indirect_union_benefits > 0 && <div className="flex justify-between text-xs"><span className="text-violet-500">Union Benefits</span><span className="text-gray-600">{fmt(cb.indirect_union_benefits)}</span></div>}
            {cb.indirect_liquidated_damages > 0 && <div className="flex justify-between text-xs"><span className="text-red-500">Liquidated Damages</span><span className="text-gray-600">{fmt(cb.indirect_liquidated_damages)}</span></div>}
            {cb.indirect_labor_burden > 0 && <div className="flex justify-between text-xs"><span className="text-blue-500">Labor Burden</span><span className="text-gray-600">{fmt(cb.indirect_labor_burden)}</span></div>}
            {cb.indirect_sales_tax > 0 && <div className="flex justify-between text-xs"><span className="text-emerald-500">Sales Tax</span><span className="text-gray-600">{fmt(cb.indirect_sales_tax)}</span></div>}
            {cb.indirect_small_tools > 0 && <div className="flex justify-between text-xs"><span className="text-gray-500">Small Tools</span><span className="text-gray-600">{fmt(cb.indirect_small_tools)}</span></div>}
            {cb.indirect_supervision > 0 && <div className="flex justify-between text-xs"><span className="text-violet-500">Supervision</span><span className="text-gray-600">{fmt(cb.indirect_supervision)}</span></div>}
            {cb.indirect_permit_fees > 0 && <div className="flex justify-between text-xs"><span className="text-gray-500">Permit Fees</span><span className="text-gray-600">{fmt(cb.indirect_permit_fees)}</span></div>}
            {cb.indirect_fuel_surcharge > 0 && <div className="flex justify-between text-xs"><span className="text-gray-500">Fuel Surcharge</span><span className="text-gray-600">{fmt(cb.indirect_fuel_surcharge)}</span></div>}
            <div className="border-t border-gray-200 pt-1.5 flex justify-between text-xs"><span className="text-gray-500">Profit</span><span className="text-gray-600">{fmt(cb.markup_profit)}</span></div>
            {cb.markup_escalation > 0 && <div className="flex justify-between text-xs"><span className="text-gray-400">Escalation</span><span className="text-gray-600">{fmt(cb.markup_escalation)}</span></div>}
            {cb.markup_contingency > 0 && <div className="flex justify-between text-xs"><span className="text-gray-400">Contingency</span><span className="text-gray-600">{fmt(cb.markup_contingency)}</span></div>}
            {cb.indirect_design_fee > 0 && <div className="flex justify-between text-xs"><span className="text-amber-500">Design Fee</span><span className="text-gray-600">{fmt(cb.indirect_design_fee)}</span></div>}
            <div className="border-t-2 border-[#0a200a] pt-2 flex justify-between text-sm font-black"><span className="text-[#0a200a]">BASE BID</span><span className="text-[#C9A84C]">{fmt(cb.base_bid)}</span></div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="text-sm font-bold text-[#0a200a] uppercase tracking-widest mb-3 flex items-center gap-2"><Layers size={14} className="text-[#C9A84C]" /> Scope by Category</h3>
          <div className="space-y-1.5">
            {(r.scope_summary?.categories_summary || []).slice(0, 12).map((cs: any) => (
              <div key={cs.category} className="flex justify-between text-xs">
                <span className="text-gray-500 truncate max-w-[200px]">{cs.category} ({cs.count})</span>
                <span className="text-[#0a200a] font-medium">{fmt(cs.total)}</span>
              </div>
            ))}
          </div>
          {r.scope_summary?.rooms_summary?.length > 0 && (
            <>
              <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-4 mb-2">By Room</h4>
              <div className="space-y-1">
                {r.scope_summary.rooms_summary.slice(0, 8).map((rs: any) => (
                  <div key={rs.room} className="flex justify-between text-xs">
                    <span className="text-gray-500 truncate max-w-[200px]">{rs.room} ({rs.count})</span>
                    <span className="text-gray-600">{fmt(rs.total)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {(r.exclusions?.length > 0 || r.clarifications?.length > 0 || r.risk_factors?.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
          {r.exclusions?.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
              <h3 className="text-xs font-bold text-red-700 uppercase tracking-widest mb-2">Exclusions ({r.exclusions.length})</h3>
              <div className="space-y-1">{r.exclusions.slice(0, 8).map((e: any, i: number) => <p key={i} className="text-[10px] text-red-800">• {e.description}</p>)}</div>
            </div>
          )}
          {r.clarifications?.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
              <h3 className="text-xs font-bold text-amber-700 uppercase tracking-widest mb-2">Clarifications ({r.clarifications.length})</h3>
              <div className="space-y-1">{r.clarifications.slice(0, 8).map((c: any, i: number) => <p key={i} className="text-[10px] text-amber-800">• {c.description}</p>)}</div>
            </div>
          )}
          {r.risk_factors?.length > 0 && (
            <div className="bg-violet-50 border border-violet-200 rounded-xl p-4">
              <h3 className="text-xs font-bold text-violet-700 uppercase tracking-widest mb-2">Risk Factors ({r.risk_factors.length})</h3>
              <div className="space-y-1">{r.risk_factors.slice(0, 8).map((f: string, i: number) => <p key={i} className="text-[10px] text-violet-800">• {f}</p>)}</div>
            </div>
          )}
        </div>
      )}

      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <h3 className="text-sm font-bold text-[#0a200a] uppercase tracking-widest mb-4 flex items-center gap-2"><Download size={14} className="text-[#C9A84C]" /> Download Bid Package</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            { key: "bid-letter", label: "Bid Cover Letter", desc: "Professional bid proposal letter", icon: FileDown, color: "bg-[#0a200a] text-white" },
            { key: "estimate", label: "Detailed Estimate", desc: "Line-by-line cost breakdown", icon: FileDown, color: "bg-[#0a200a] text-white" },
            { key: "scope", label: "Scope of Work", desc: "Inclusions, exclusions, clarifications", icon: FileDown, color: "bg-[#0a200a] text-white" },
            { key: "takeoff-excel", label: "Quantity Takeoff", desc: "Full takeoff with costs (Excel)", icon: FileSpreadsheet, color: "bg-emerald-600 text-white" },
            { key: "hardware-excel", label: "Hardware Schedule", desc: "Complete hardware list (Excel)", icon: FileSpreadsheet, color: "bg-emerald-600 text-white" },
          ].map(btn => {
            const Icon = btn.icon;
            return (
              <button key={btn.key} onClick={() => onDownload(btn.key)} disabled={downloading[btn.key]}
                className={`flex items-center gap-3 p-4 rounded-xl ${btn.color} hover:opacity-90 disabled:opacity-50 transition-all text-left`}>
                <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                  {downloading[btn.key] ? <Loader2 size={18} className="animate-spin" /> : <Icon size={18} />}
                </div>
                <div><p className="text-xs font-bold">{btn.label}</p><p className="text-[10px] opacity-80">{btn.desc}</p></div>
              </button>
            );
          })}
        </div>
      </div>

      <TrainingUpload
        serviceType="bid"
        projectName={state.projectInfo?.project_name}
        originalResult={{ bidResult: state.bidResult, bidMeta: state.bidMeta }}
      />
    </div>
  );
}

export default function BidCreator() {
  const [, navigate] = useLocation();
  const [state, setState] = useState<WizardState>(INITIAL);
  const [downloading, setDownloading] = useState<Record<string, boolean>>({});
  const [calculating, setCalculating] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval>>();

  const stopPolling = () => { if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = undefined; } };
  useEffect(() => () => stopPolling(), []);

  const handleAnalyse = async () => {
    setState(s => ({ ...s, step: 3, progress: 2, currentStep: "Uploading drawings...", error: "" }));
    try {
      const fd = new FormData();
      for (const [key, val] of Object.entries(state.projectInfo)) {
        if (val !== null && val !== undefined && val !== "" && !Array.isArray(val) && typeof val !== "object") {
          fd.append(key, String(val));
        }
      }
      if (state.projectInfo.scope_inclusions.length > 0) fd.append("scope_inclusions", JSON.stringify(state.projectInfo.scope_inclusions));
      state.files.forEach(f => fd.append("files", f));

      const res = await fetch(`${BASE_URL}/api/bid/analyse`, { method: "POST", body: fd, credentials: "include" });
      const { jobId, error } = await res.json();
      if (!res.ok || error) throw new Error(error || "Failed to start");

      setState(s => ({ ...s, jobId, progress: 5 }));

      pollRef.current = setInterval(async () => {
        try {
          const r = await fetch(`${BASE_URL}/api/bid/status/${jobId}`, { credentials: "include" });
          const data = await r.json();
          setState(s => ({ ...s, progress: data.progress || s.progress, currentStep: data.currentStep || s.currentStep }));
          if (data.status === "complete") {
            stopPolling();
            setState(s => ({ ...s, step: 4, extracted: data.extracted, progress: 100 }));
          } else if (data.status === "error") {
            stopPolling();
            setState(s => ({ ...s, error: data.error || "Analysis failed" }));
          }
        } catch (pollErr: any) {
          const msg = pollErr?.message || "";
          if (msg.includes("401") || msg.includes("403") || msg.includes("NetworkError") || msg.includes("Failed to fetch")) {
            stopPolling();
            setState(s => ({ ...s, error: "Connection lost during analysis. Please try again." }));
          }
        }
      }, 1500);
    } catch (err: any) {
      setState(s => ({ ...s, error: err.message || "Upload failed" }));
    }
  };

  const handlePromptAnalyse = async () => {
    setState(s => ({ ...s, step: 3, progress: 2, currentStep: "Sending your description to AI...", error: "" }));
    try {
      const res = await fetch(`${BASE_URL}/api/bid/analyse-prompt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ prompt: state.promptText, projectInfo: state.projectInfo }),
      });
      const { jobId, error } = await res.json();
      if (!res.ok || error) throw new Error(error || "Failed to start");

      setState(s => ({ ...s, jobId, progress: 5 }));

      pollRef.current = setInterval(async () => {
        try {
          const r = await fetch(`${BASE_URL}/api/bid/status/${jobId}`, { credentials: "include" });
          const data = await r.json();
          setState(s => ({ ...s, progress: data.progress || s.progress, currentStep: data.currentStep || s.currentStep }));
          if (data.status === "complete") {
            stopPolling();
            setState(s => ({ ...s, step: 4, extracted: data.extracted, progress: 100 }));
          } else if (data.status === "error") {
            stopPolling();
            setState(s => ({ ...s, error: data.error || "Analysis failed" }));
          }
        } catch (pollErr: any) {
          const msg = pollErr?.message || "";
          if (msg.includes("401") || msg.includes("403") || msg.includes("NetworkError") || msg.includes("Failed to fetch")) {
            stopPolling();
            setState(s => ({ ...s, error: "Connection lost during analysis. Please try again." }));
          }
        }
      }, 1500);
    } catch (err: any) {
      setState(s => ({ ...s, error: err.message || "Failed to submit prompt" }));
    }
  };

  const handleCalculate = async () => {
    setCalculating(true);
    try {
      const body: any = { extracted: state.extracted, settings: state.settings, projectInfo: state.projectInfo };
      if (state.pricingDb?.pricingDbId) body.pricingDbId = state.pricingDb.pricingDbId;
      const res = await fetch(`${BASE_URL}/api/bid/calculate`, {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Calculation failed");
      setState(s => ({ ...s, step: 5, bidResult: data.result, bidMeta: data.meta }));
    } catch (err: any) {
      alert(`Calculation failed: ${err.message}`);
    } finally {
      setCalculating(false);
    }
  };

  const handleDownload = async (type: string) => {
    setDownloading(d => ({ ...d, [type]: true }));
    try {
      const res = await fetch(`${BASE_URL}/api/bid/prepare-download`, {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ type, result: state.bidResult, meta: state.bidMeta, projectInfo: state.projectInfo, settings: state.settings }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Download failed (${res.status})`);
      }
      const { token } = await res.json();
      window.open(`${BASE_URL}/api/bid/download/${token}`, "_blank");
    } catch (err: any) {
      alert(`Download failed: ${err.message}`);
    } finally {
      setDownloading(d => ({ ...d, [type]: false }));
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF8]">
      <nav className="bg-[#0a200a] border-b border-[#C9A84C]/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <button onClick={() => navigate("/")} className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-[#C9A84C] rounded flex items-center justify-center"><span className="text-[#0a200a] font-black text-[10px]">B</span></div>
            <span className="text-white font-bold text-sm tracking-wide">BID<span className="text-[#C9A84C]">ALLY</span> AI</span>
          </button>
          <div className="hidden sm:flex items-center gap-6">
            {[["Estimator", "/"], ["Takeoff", "/takeoff"], ["Scope", "/scope-of-work"], ["RFI Log", "/rfi-log"], ["Report", "/project-report"], ["Bid Creator", "/bid-creator"], ["Learn", "/learn"]].map(([label, path]) => (
              <button key={label} onClick={() => navigate(path)}
                className={`text-xs font-semibold uppercase tracking-widest transition-colors ${path === "/bid-creator" ? "text-[#C9A84C]" : "text-gray-400 hover:text-white"}`}>
                {label}
              </button>
            ))}
          </div>
          <button onClick={() => navigate("/account")} className="text-xs text-gray-400 hover:text-white transition-colors font-medium">Account</button>
        </div>
      </nav>

      {state.step === 1 && (
        <div className="bg-[#0a200a] py-14 px-4">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-[#C9A84C]/15 border border-[#C9A84C]/30 rounded-full px-4 py-1.5 mb-5">
              <DollarSign size={13} className="text-[#C9A84C]" />
              <span className="text-[#C9A84C] text-xs font-semibold uppercase tracking-wider">AI-Powered Bid Engine</span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-black text-white mb-4 leading-tight">
              Online Bid<br /><span className="text-[#C9A84C]">Creator</span>
            </h1>
            <p className="text-gray-300 text-lg mb-8 max-w-xl mx-auto leading-relaxed">
              Upload drawings or describe your scope — get a defensible, bid-ready package with scope extraction, quantity takeoff, pricing, and professional bid documents.
            </p>
            <div className="flex flex-wrap justify-center gap-3 mb-2">
              {["AI Scope Extraction", "Quantity Takeoff", "Cost Buildup", "Bid Letter PDF", "Scope Document", "Hardware Schedule"].map(b => (
                <span key={b} className="flex items-center gap-1.5 bg-white/10 text-white text-xs px-3 py-1.5 rounded-full font-medium">
                  <CheckCircle2 size={12} className="text-[#C9A84C]" /> {b}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="max-w-5xl mx-auto px-4 py-10">
        {state.step !== 3 && <StepBar current={state.step} />}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          {state.step === 1 && <Step1Info state={state} setState={setState} />}
          {state.step === 2 && <Step2Upload state={state} setState={setState} onAnalyse={handleAnalyse} onPromptAnalyse={handlePromptAnalyse} />}
          {state.step === 3 && <Step3Analysis state={state} setState={setState} />}
          {state.step === 4 && <Step4Pricing state={state} setState={setState} onCalculate={handleCalculate} />}
          {state.step === 5 && <Step5Results state={state} onDownload={handleDownload} downloading={downloading} />}
        </div>
      </div>
    </div>
  );
}
