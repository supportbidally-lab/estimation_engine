import { useState, useCallback, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { SetupPromoBanner } from "@/components/wizard/SetupPromoBanner";
import { SEOHead } from "@/components/seo/SEOHead";
import { TrainingUpload } from "@/components/TrainingUpload";
import {
  Upload, FileText, Cpu, Download, ChevronRight,
  ChevronLeft, CheckCircle2, AlertCircle, Loader2,
  BarChart3, Layers, Package, FileSpreadsheet, X,
  Building2, User, Tag, StickyNote, Zap, ArrowRight,
  Shield, AlertTriangle, Info, Wrench, FileDown,
  Search, CalendarDays, MapPin, Ruler, Hash
} from "lucide-react";

interface TakeoffItem {
  item_number: number;
  item_name: string;
  description: string;
  category: string;
  scope_of_work: string;
  level: string;
  location: string;
  room_number: string;
  width_inches: number;
  height_inches: number;
  depth_inches: number;
  quantity: number;
  unit: string;
  material: string;
  finish: string;
  hardware: string;
  notes: string;
  sheet_ref: string;
  drawing_scale: string;
  section_detail_ref: string;
  complexity: "Simple" | "Medium" | "Complex";
  confidence: "High" | "Medium" | "Low";
  confidence_reason: string;
  fabrication_type: string;
  awi_grade_tag: string;
  revision_flag: boolean;
}

interface MissingInfoAlert {
  type: string;
  description: string;
  severity: "Critical" | "Warning" | "Info";
  sheet_ref: string;
}

interface Assumption {
  item_ref: string;
  what_was_assumed: string;
  basis: string;
}

interface HardwareScheduleItem {
  item_name: string;
  manufacturer: string;
  model_number: string;
  finish: string;
  size_spec: string;
  application: string;
  where_used: string;
  quantity: number;
  notes: string;
}

interface MaterialSpecItem {
  material_code: string;
  material_category: string;
  manufacturer: string;
  product_name: string;
  description: string;
  specification: string;
  where_used: string;
  estimated_quantity: string;
  lead_time_notes: string;
  substitution_notes: string;
}

interface RoomFinishItem {
  room_number: string;
  room_name: string;
  base: string;
  floor: string;
  wall_n: string;
  wall_e: string;
  wall_s: string;
  wall_w: string;
  ceiling: string;
  ceiling_height: string;
  comments: string;
}

interface DrawingIndexItem {
  page_number: number;
  sheet_number: string;
  sheet_title: string;
  drawing_scale: string;
  category: string;
  contains_millwork: boolean;
  millwork_type: string;
}

interface TitleBlock {
  project_name: string;
  project_code: string;
  project_address: string;
  building_area: string;
  occupancy_type: string;
  architect: string;
  architect_address: string;
  architect_phone: string;
  client_name: string;
  client_address: string;
  date: string;
  revision: string;
  sheet_numbers: string[];
  applicable_standards: string;
}

interface TakeoffMeta {
  project_name: string;
  drawing_type: string;
  scale: string;
  general_notes: string;
  executive_summary: string;
  general_millwork_notes: string;
  drawing_confidence: "High" | "Medium" | "Low";
  sheets_analyzed: number;
  title_block: TitleBlock;
  missing_info_alerts: MissingInfoAlert[];
  assumptions: Assumption[];
  hardware_schedule: HardwareScheduleItem[];
  material_specs: MaterialSpecItem[];
  room_finish_schedule: RoomFinishItem[];
  drawing_index: DrawingIndexItem[];
}

interface ProjectInfo {
  client_name: string;
  project_name: string;
  awi_grade: string;
  notes: string;
  project_type: string;
  building_type: string;
  scope_inclusions: string[];
  scope_exclusions: string;
  architect_name: string;
  general_contractor: string;
  bid_date: string;
  project_address: string;
  square_footage: string;
  num_floors: string;
  drawing_scale: string;
  linked_project_id: number | null;
  user_prompt: string;
}

interface ExistingProject {
  id: number;
  projectName: string;
  clientCompany: string;
  clientEmail: string;
  status: string;
  refNum: string;
  projectInfoData?: Record<string, any>;
}

interface WizardState {
  step: 1 | 2 | 3 | 4;
  projectInfo: ProjectInfo;
  files: File[];
  jobId: string;
  items: TakeoffItem[];
  meta: TakeoffMeta;
  progress: number;
  currentStep: string;
  error: string;
}

const emptyMeta: TakeoffMeta = {
  project_name: "",
  drawing_type: "Mixed",
  scale: "Unknown",
  general_notes: "",
  executive_summary: "",
  general_millwork_notes: "",
  drawing_confidence: "Medium",
  sheets_analyzed: 0,
  title_block: { project_name: "", project_code: "", project_address: "", building_area: "", occupancy_type: "", architect: "", architect_address: "", architect_phone: "", client_name: "", client_address: "", date: "", revision: "", sheet_numbers: [], applicable_standards: "" },
  missing_info_alerts: [],
  assumptions: [],
  hardware_schedule: [],
  material_specs: [],
  room_finish_schedule: [],
  drawing_index: [],
};

const INITIAL_PROJECT_INFO: ProjectInfo = {
  client_name: "", project_name: "", awi_grade: "Premium", notes: "",
  project_type: "", building_type: "", scope_inclusions: [],
  scope_exclusions: "", architect_name: "", general_contractor: "",
  bid_date: "", project_address: "", square_footage: "", num_floors: "",
  drawing_scale: "", linked_project_id: null, user_prompt: "",
};

const INITIAL_STATE: WizardState = {
  step: 1,
  projectInfo: { ...INITIAL_PROJECT_INFO },
  files: [],
  jobId: "",
  items: [],
  meta: emptyMeta,
  progress: 0,
  currentStep: "",
  error: "",
};

const AWI_GRADES = ["None", "Custom", "Premium", "Economy"];
const PROJECT_TYPES = ["New Construction", "Renovation", "Tenant Improvement", "Addition", "Remodel"];
const BUILDING_TYPES = [
  "Commercial Office", "Healthcare", "Hospitality", "Education",
  "Residential", "Retail", "Restaurant", "Mixed-Use", "Government", "Religious", "Other"
];
const SCOPE_OPTIONS = [
  "Casework", "Countertops", "Trim / Moulding", "Doors & Frames",
  "Wall Paneling", "Shelving", "Reception Desk", "Custom Millwork",
  "Hardware", "Specialty Items"
];
const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

function groupByCategory(items: TakeoffItem[]) {
  const grouped: Record<string, TakeoffItem[]> = {};
  for (const item of items) {
    const cat = item.category || "Other";
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(item);
  }
  return grouped;
}

function groupByLevelThenRoom(items: TakeoffItem[]): Map<string, Map<string, TakeoffItem[]>> {
  const levelMap = new Map<string, Map<string, TakeoffItem[]>>();
  for (const item of items) {
    const level = item.level || "Level 1";
    const room = item.location || "Unspecified";
    if (!levelMap.has(level)) levelMap.set(level, new Map());
    const roomMap = levelMap.get(level)!;
    if (!roomMap.has(room)) roomMap.set(room, []);
    roomMap.get(room)!.push(item);
  }
  return levelMap;
}

function totalQty(items: TakeoffItem[]) {
  return items.reduce((s, i) => s + (i.quantity || 1), 0);
}

function dimStr(item: TakeoffItem) {
  const parts = [];
  if (item.width_inches) parts.push(`W${item.width_inches}"`);
  if (item.height_inches) parts.push(`H${item.height_inches}"`);
  if (item.depth_inches) parts.push(`D${item.depth_inches}"`);
  return parts.join(" × ") || "—";
}

function confidenceStats(items: TakeoffItem[]) {
  return items.reduce(
    (acc, i) => {
      const c = i.confidence || "Medium";
      if (c === "High") acc.high++;
      else if (c === "Medium") acc.medium++;
      else acc.low++;
      return acc;
    },
    { high: 0, medium: 0, low: 0 }
  );
}

const complexityColor: Record<string, string> = {
  Simple: "text-emerald-600 bg-emerald-50",
  Medium: "text-orange-500 bg-orange-50",
  Complex: "text-red-600 bg-red-50",
};

const confidenceColor: Record<string, string> = {
  High: "text-emerald-600 bg-emerald-50 border-emerald-200",
  Medium: "text-orange-500 bg-orange-50 border-orange-200",
  Low: "text-red-600 bg-red-50 border-red-200",
};

const severityIcon: Record<string, typeof AlertCircle> = {
  Critical: AlertCircle,
  Warning: AlertTriangle,
  Info: Info,
};

const severityStyle: Record<string, string> = {
  Critical: "text-red-600 bg-red-50 border-red-200",
  Warning: "text-orange-500 bg-orange-50 border-orange-200",
  Info: "text-emerald-500 bg-emerald-50 border-emerald-200",
};

function StepIndicator({ step, current }: { step: number; current: number }) {
  const done = current > step;
  const active = current === step;
  const labels = ["Project Info", "Upload Drawings", "AI Analysis", "Results"];
  const icons = [User, Upload, Cpu, BarChart3];
  const Icon = icons[step - 1];
  return (
    <div className="flex flex-col items-center gap-1">
      <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all
        ${done ? "bg-[#C9A84C] border-[#C9A84C] text-white" :
          active ? "bg-[#0a200a] border-[#C9A84C] text-white" :
          "bg-white border-gray-300 text-gray-400"}`}>
        {done ? <CheckCircle2 size={18} /> : <Icon size={18} />}
      </div>
      <span className={`text-xs font-medium hidden sm:block ${active ? "text-[#0a200a]" : done ? "text-[#C9A84C]" : "text-gray-400"}`}>
        {labels[step - 1]}
      </span>
    </div>
  );
}

function StepBar({ current }: { current: number }) {
  return (
    <div className="flex items-center justify-center gap-0 mb-8 px-4">
      {[1, 2, 3, 4].map((s, i) => (
        <div key={s} className="flex items-center">
          <StepIndicator step={s} current={current} />
          {i < 3 && (
            <div className={`w-12 sm:w-20 h-0.5 mx-1 transition-all
              ${current > s ? "bg-[#C9A84C]" : "bg-gray-200"}`} />
          )}
        </div>
      ))}
    </div>
  );
}

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block text-xs font-semibold text-[#0a200a] uppercase tracking-widest mb-1.5">
      {children}{required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
  );
}

const inputCls = "w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9A84C] focus:border-transparent bg-white";

function SectionDivider({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-3 pt-4">
      <div className="h-px flex-1 bg-gray-200" />
      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">{title}</span>
      <div className="h-px flex-1 bg-gray-200" />
    </div>
  );
}

function Step1Info({ state, setState }: { state: WizardState; setState: React.Dispatch<React.SetStateAction<WizardState>> }) {
  const { projectInfo } = state;
  const [projects, setProjects] = useState<ExistingProject[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [showOptional, setShowOptional] = useState(false);

  useEffect(() => {
    setLoadingProjects(true);
    fetch(`${BASE_URL}/api/projects`, { credentials: "include" })
      .then(r => r.ok ? r.json() : { data: [] })
      .then(d => setProjects(d.data || []))
      .catch(() => {})
      .finally(() => setLoadingProjects(false));
  }, []);

  const set = (field: keyof ProjectInfo) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setState(s => ({ ...s, projectInfo: { ...s.projectInfo, [field]: e.target.value } }));

  const toggleScope = (scope: string) => {
    setState(s => {
      const current = s.projectInfo.scope_inclusions || [];
      const next = current.includes(scope) ? current.filter(x => x !== scope) : [...current, scope];
      return { ...s, projectInfo: { ...s.projectInfo, scope_inclusions: next } };
    });
  };

  const handleProjectSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = parseInt(e.target.value, 10);
    if (!id) {
      setState(s => ({ ...s, projectInfo: { ...INITIAL_PROJECT_INFO } }));
      return;
    }
    const proj = projects.find(p => p.id === id);
    if (!proj) return;
    const info = proj.projectInfoData || {};
    setState(s => ({
      ...s,
      projectInfo: {
        ...INITIAL_PROJECT_INFO,
        project_name: proj.projectName || "",
        client_name: proj.clientCompany || "",
        linked_project_id: proj.id,
        project_type: info.project_type || "",
        building_type: info.building_type || "",
        awi_grade: info.awi_grade || "Premium",
        architect_name: info.architect_name || "",
        general_contractor: info.general_contractor || "",
        project_address: info.project_address || "",
        square_footage: info.square_footage || "",
        num_floors: info.num_floors || "",
        drawing_scale: info.drawing_scale || "",
        scope_inclusions: Array.isArray(info.scope_inclusions) ? info.scope_inclusions : [],
        scope_exclusions: info.scope_exclusions || "",
        notes: info.notes || "",
        bid_date: info.bid_date || "",
      },
    }));
  };

  const canContinue = projectInfo.project_name.trim().length > 0;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#0a200a] mb-4">
          <Building2 size={26} className="text-[#C9A84C]" />
        </div>
        <h2 className="text-2xl font-bold text-[#0a200a]">Project Information</h2>
        <p className="text-gray-500 mt-1 text-sm">Provide project details to get the most accurate AI takeoff</p>
      </div>

      {projects.length > 0 && (
        <div className="mb-6 bg-[#0a200a]/5 border border-[#0a200a]/10 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Search size={14} className="text-[#C9A84C]" />
            <span className="text-xs font-semibold text-[#0a200a] uppercase tracking-widest">Load from Existing Project</span>
          </div>
          <select
            className={inputCls}
            value={projectInfo.linked_project_id ?? ""}
            onChange={handleProjectSelect}
          >
            <option value="">Start fresh — enter details below</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>
                {p.projectName}{p.clientCompany ? ` — ${p.clientCompany}` : ""}{p.refNum ? ` (${p.refNum})` : ""}
              </option>
            ))}
          </select>
          {loadingProjects && <p className="text-xs text-gray-400 mt-1">Loading projects...</p>}
        </div>
      )}

      <div className="space-y-4">
        <SectionDivider title="Essential Details" />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <FieldLabel required>Project Name</FieldLabel>
            <input className={inputCls} placeholder="e.g. Westbrook Corporate Office — Suite 400"
              value={projectInfo.project_name} onChange={set("project_name")} />
          </div>

          <div>
            <FieldLabel>Client / Company</FieldLabel>
            <input className={inputCls} placeholder="e.g. Hanson Group TX"
              value={projectInfo.client_name} onChange={set("client_name")} />
          </div>

          <div>
            <FieldLabel>AWI Grade</FieldLabel>
            <select className={inputCls} value={projectInfo.awi_grade} onChange={set("awi_grade")}>
              {AWI_GRADES.map(g => <option key={g}>{g}</option>)}
            </select>
          </div>

          <div>
            <FieldLabel>Project Type</FieldLabel>
            <select className={inputCls} value={projectInfo.project_type} onChange={set("project_type")}>
              <option value="">Select type...</option>
              {PROJECT_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>

          <div>
            <FieldLabel>Building Type</FieldLabel>
            <select className={inputCls} value={projectInfo.building_type} onChange={set("building_type")}>
              <option value="">Select type...</option>
              {BUILDING_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
        </div>

        <div>
          <FieldLabel>Scope of Work — What to Include</FieldLabel>
          <p className="text-xs text-gray-400 mb-2">Select the millwork categories relevant to this project</p>
          <div className="flex flex-wrap gap-2">
            {SCOPE_OPTIONS.map(scope => {
              const selected = (projectInfo.scope_inclusions || []).includes(scope);
              return (
                <button key={scope} type="button" onClick={() => toggleScope(scope)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-all
                    ${selected
                      ? "bg-[#0a200a] text-white border-[#0a200a]"
                      : "bg-white text-gray-600 border-gray-200 hover:border-[#C9A84C]"}`}>
                  {selected && <span className="mr-1">&#10003;</span>}{scope}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <FieldLabel>Scope Exclusions</FieldLabel>
          <input className={inputCls} placeholder="e.g. Bathroom accessories, kitchen appliances..."
            value={projectInfo.scope_exclusions} onChange={set("scope_exclusions")} />
        </div>

        <button
          type="button"
          onClick={() => setShowOptional(!showOptional)}
          className="flex items-center gap-2 text-xs font-semibold text-[#C9A84C] hover:text-[#0a200a] transition-colors pt-1"
        >
          <ChevronRight size={14} className={`transition-transform ${showOptional ? "rotate-90" : ""}`} />
          {showOptional ? "Hide" : "Show"} Optional Details
        </button>

        {showOptional && (
          <>
            <SectionDivider title="Project Details" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel>Architect</FieldLabel>
                <input className={inputCls} placeholder="e.g. Gensler"
                  value={projectInfo.architect_name} onChange={set("architect_name")} />
              </div>
              <div>
                <FieldLabel>General Contractor</FieldLabel>
                <input className={inputCls} placeholder="e.g. Turner Construction"
                  value={projectInfo.general_contractor} onChange={set("general_contractor")} />
              </div>
              <div>
                <FieldLabel>Bid Date</FieldLabel>
                <input type="date" className={inputCls}
                  value={projectInfo.bid_date} onChange={set("bid_date")} />
              </div>
              <div>
                <FieldLabel>Project Address</FieldLabel>
                <input className={inputCls} placeholder="City, State"
                  value={projectInfo.project_address} onChange={set("project_address")} />
              </div>
              <div>
                <FieldLabel>Square Footage</FieldLabel>
                <input className={inputCls} placeholder="e.g. 25,000" inputMode="numeric"
                  value={projectInfo.square_footage} onChange={set("square_footage")} />
              </div>
              <div>
                <FieldLabel>Number of Floors</FieldLabel>
                <input className={inputCls} placeholder="e.g. 3" inputMode="numeric"
                  value={projectInfo.num_floors} onChange={set("num_floors")} />
              </div>
              <div>
                <FieldLabel>Drawing Scale (if known)</FieldLabel>
                <input className={inputCls} placeholder="e.g. 1/4 inch = 1 foot"
                  value={projectInfo.drawing_scale} onChange={set("drawing_scale")} />
              </div>
            </div>

            <SectionDivider title="Notes" />
            <div>
              <FieldLabel>Additional Notes / Special Requirements</FieldLabel>
              <textarea className={`${inputCls} resize-none`} rows={3}
                placeholder="Any special requirements, exclusions, or notes for the estimator..."
                value={projectInfo.notes} onChange={set("notes")} />
            </div>

            <div>
              <FieldLabel>AI Prompt — Custom Instructions</FieldLabel>
              <textarea className={`${inputCls} resize-none`} rows={3}
                placeholder="Give the AI specific instructions: e.g. 'Focus on kitchen cabinetry only', 'Use maple as default wood species', 'Include blocking for wall-mounted items'..."
                value={projectInfo.user_prompt} onChange={set("user_prompt")} />
              <p className="text-xs text-gray-400 mt-1">Optional — guide the AI to focus on specific areas, materials, or conditions</p>
            </div>
          </>
        )}
      </div>

      <div className="mt-8 flex justify-end">
        <button disabled={!canContinue} onClick={() => setState(s => ({ ...s, step: 2 }))}
          className="flex items-center gap-2 px-8 py-3 bg-[#0a200a] text-white rounded-lg font-semibold text-sm
            hover:bg-[#0a200a]/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all">
          Continue <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

const ESSENTIAL_FILE_TYPES = [
  { label: "Architectural Floor Plans", desc: "Primary floor plan sheets showing layout and dimensions" },
  { label: "Interior Elevations", desc: "Wall elevations showing millwork heights and details" },
];
const OPTIONAL_FILE_TYPES = [
  { label: "Millwork Detail Sheets", desc: "Section details, edge profiles, joinery" },
  { label: "Finish Schedule", desc: "Material and finish specifications" },
  { label: "Door Schedule", desc: "Door types, sizes, and hardware sets" },
  { label: "Specifications (Div 6/12)", desc: "Written specifications for woodwork and furnishings" },
  { label: "Reflected Ceiling Plans", desc: "Ceiling-mounted millwork, soffits, etc." },
];

function Step2Upload({ state, setState, onAnalyse }: {
  state: WizardState;
  setState: React.Dispatch<React.SetStateAction<WizardState>>;
  onAnalyse: () => void;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const addFiles = (newFiles: FileList | File[]) => {
    const pdfs = Array.from(newFiles).filter(f => f.type === "application/pdf");
    setState(s => {
      const existing = new Set(s.files.map(f => f.name));
      const toAdd = pdfs.filter(f => !existing.has(f.name));
      return { ...s, files: [...s.files, ...toAdd] };
    });
  };

  const removeFile = (name: string) =>
    setState(s => ({ ...s, files: s.files.filter(f => f.name !== name) }));

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  }, []);

  const totalSize = state.files.reduce((s, f) => s + f.size, 0);
  const canContinue = state.files.length > 0;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#0a200a] mb-4">
          <Upload size={26} className="text-[#C9A84C]" />
        </div>
        <h2 className="text-2xl font-bold text-[#0a200a]">Upload Architectural Drawings</h2>
        <p className="text-gray-500 mt-1 text-sm">
          Upload PDF drawings for your takeoff.{" "}
          {state.projectInfo.project_name && (
            <span className="text-[#0a200a] font-medium">Project: {state.projectInfo.project_name}</span>
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <div className="border border-[#0a200a]/20 rounded-xl p-4 bg-[#0a200a]/[0.02]">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-5 h-5 rounded-full bg-[#0a200a] flex items-center justify-center">
              <span className="text-white text-[9px] font-black">!</span>
            </div>
            <span className="text-xs font-bold text-[#0a200a] uppercase tracking-wider">Essential Drawings</span>
          </div>
          <ul className="space-y-2">
            {ESSENTIAL_FILE_TYPES.map(ft => (
              <li key={ft.label} className="flex items-start gap-2">
                <CheckCircle2 size={13} className="text-[#0a200a] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-[#0a200a]">{ft.label}</p>
                  <p className="text-[10px] text-gray-400">{ft.desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="border border-gray-200 rounded-xl p-4 bg-gray-50/50">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-5 h-5 rounded-full bg-gray-300 flex items-center justify-center">
              <span className="text-white text-[9px] font-black">+</span>
            </div>
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Recommended (Optional)</span>
          </div>
          <ul className="space-y-2">
            {OPTIONAL_FILE_TYPES.map(ft => (
              <li key={ft.label} className="flex items-start gap-2">
                <div className="w-3 h-3 rounded-full border border-gray-300 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-gray-600">{ft.label}</p>
                  <p className="text-[10px] text-gray-400">{ft.desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all
          ${dragging ? "border-[#C9A84C] bg-[#C9A84C]/5" : "border-gray-200 hover:border-[#0a200a]/40 hover:bg-gray-50"}`}
      >
        <input ref={inputRef} type="file" accept=".pdf" multiple hidden onChange={e => e.target.files && addFiles(e.target.files)} />
        <div className="flex flex-col items-center gap-3">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all
            ${dragging ? "bg-[#C9A84C]/20" : "bg-gray-100"}`}>
            <Upload size={22} className={dragging ? "text-[#C9A84C]" : "text-gray-400"} />
          </div>
          <div>
            <p className="font-semibold text-[#0a200a] text-sm">Drag & drop PDFs here</p>
            <p className="text-gray-400 text-xs mt-0.5">or click to browse — multiple files supported</p>
          </div>
          <span className="px-3 py-1 bg-[#0a200a] text-white text-xs rounded-full font-medium">
            Select Files
          </span>
        </div>
      </div>

      {state.files.length > 0 && (
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#0a200a] uppercase tracking-widest">
              {state.files.length} file{state.files.length > 1 ? "s" : ""} selected
            </p>
            <p className="text-xs text-gray-400">{(totalSize / 1024 / 1024).toFixed(1)} MB total</p>
          </div>
          {state.files.map(f => (
            <div key={f.name} className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3 border border-gray-100">
              <div className="flex items-center gap-3">
                <FileText size={16} className="text-[#C9A84C]" />
                <span className="text-sm text-[#0a200a] font-medium truncate max-w-[280px]">{f.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-400">{(f.size / 1024 / 1024).toFixed(1)} MB</span>
                <button onClick={e => { e.stopPropagation(); removeFile(f.name); }}
                  className="text-gray-300 hover:text-red-400 transition-colors">
                  <X size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 bg-emerald-50 border border-emerald-100 rounded-lg p-4 flex gap-3">
        <Zap size={16} className="text-emerald-500 mt-0.5 shrink-0" />
        <p className="text-xs text-emerald-700">
          The AI reads floor plans, elevations, sections, and detail sheets. Upload all relevant drawing sheets for the most complete takeoff. Multi-page PDFs are fully supported.
        </p>
      </div>

      <div className="mt-8 flex justify-between">
        <button onClick={() => setState(s => ({ ...s, step: 1 }))}
          className="flex items-center gap-2 px-6 py-3 text-gray-500 hover:text-[#0a200a] text-sm font-medium transition-colors">
          <ChevronLeft size={16} /> Back
        </button>
        <button disabled={!canContinue} onClick={onAnalyse}
          className="flex items-center gap-2 px-8 py-3 bg-[#C9A84C] text-[#0a200a] rounded-lg font-bold text-sm
            hover:bg-[#C9A84C]/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm">
          <Cpu size={16} /> Start AI Analysis
        </button>
      </div>
    </div>
  );
}

function Step3Analysis({ state }: { state: WizardState }) {
  const statusMessages = [
    "Uploading drawing files…",
    "Converting pages to visual data…",
    "Identifying millwork elements…",
    "Extracting dimensions and specs…",
    "Analyzing confidence levels…",
    "Detecting missing information…",
    "Generating hardware schedule…",
    "Categorizing items…",
    "Finalizing takeoff…",
  ];

  const msgIdx = Math.floor((state.progress / 100) * statusMessages.length);
  const displayMsg = state.currentStep || statusMessages[Math.min(msgIdx, statusMessages.length - 1)];

  if (state.error) {
    return (
      <div className="max-w-md mx-auto text-center">
        <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
          <AlertCircle size={30} className="text-red-500" />
        </div>
        <h2 className="text-xl font-bold text-[#0a200a] mb-2">Analysis Failed</h2>
        <p className="text-gray-500 text-sm mb-6">{state.error}</p>
        <p className="text-xs text-gray-400">Please go back and try again, or contact A2Z support.</p>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto text-center">
      <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-[#0a200a] mb-6 relative">
        <Cpu size={36} className="text-[#C9A84C]" />
        <div className="absolute inset-0 rounded-full border-2 border-[#C9A84C]/30 animate-ping" />
      </div>
      <h2 className="text-2xl font-bold text-[#0a200a] mb-2">AI Analyzing Drawings</h2>
      <p className="text-gray-500 text-sm mb-8">Claude Vision is reading your architectural drawings and extracting every millwork item with confidence scoring.</p>

      <div className="w-full bg-gray-100 rounded-full h-3 mb-3 overflow-hidden">
        <div
          className="bg-gradient-to-r from-[#0a200a] to-[#C9A84C] h-3 rounded-full transition-all duration-700"
          style={{ width: `${state.progress}%` }}
        />
      </div>
      <div className="flex justify-between items-center mb-6">
        <p className="text-xs text-gray-500 text-left">{displayMsg}</p>
        <p className="text-xs font-bold text-[#0a200a]">{state.progress}%</p>
      </div>

      {state.items.length > 0 && (
        <div className="bg-emerald-50 border border-emerald-100 rounded-lg px-6 py-3 inline-flex items-center gap-2">
          <CheckCircle2 size={14} className="text-emerald-500" />
          <span className="text-sm text-emerald-700 font-medium">{state.items.length} items extracted so far</span>
        </div>
      )}

      <div className="mt-8 flex justify-center gap-2">
        <Loader2 size={14} className="animate-spin text-[#C9A84C]" />
        <span className="text-xs text-gray-400">This typically takes 15–60 seconds per file</span>
      </div>
    </div>
  );
}

function ConfidenceBadge({ level }: { level: string }) {
  const cls = confidenceColor[level] || confidenceColor.Medium;
  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-bold border ${cls}`}>
      {level === "High" && <Shield size={10} />}
      {level === "Medium" && <AlertTriangle size={10} />}
      {level === "Low" && <AlertCircle size={10} />}
      {level}
    </span>
  );
}

function MissingInfoPanel({ alerts }: { alerts: MissingInfoAlert[] }) {
  if (!alerts || alerts.length === 0) return null;

  const critical = alerts.filter(a => a.severity === "Critical");
  const warnings = alerts.filter(a => a.severity === "Warning");
  const infos = alerts.filter(a => a.severity === "Info");
  const sorted = [...critical, ...warnings, ...infos];

  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden mb-6">
      <div className="px-5 py-3 bg-red-50 border-b border-red-100 flex items-center gap-2">
        <AlertCircle size={16} className="text-red-500" />
        <span className="text-sm font-semibold text-red-700">Missing Information Alerts ({alerts.length})</span>
        {critical.length > 0 && (
          <span className="ml-auto text-xs font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
            {critical.length} Critical
          </span>
        )}
      </div>
      <div className="divide-y divide-gray-50 max-h-60 overflow-y-auto">
        {sorted.map((alert, i) => {
          const SevIcon = severityIcon[alert.severity] || Info;
          const style = severityStyle[alert.severity] || severityStyle.Info;
          return (
            <div key={i} className="flex items-start gap-3 px-5 py-3">
              <div className={`mt-0.5 p-1 rounded ${style}`}>
                <SevIcon size={12} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#0a200a]">{alert.type}</span>
                  {alert.sheet_ref && (
                    <span className="text-xs text-gray-400">Sheet: {alert.sheet_ref}</span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-0.5">{alert.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AssumptionsPanel({ assumptions }: { assumptions: Assumption[] }) {
  const [expanded, setExpanded] = useState(false);

  if (!assumptions || assumptions.length === 0) return null;

  const shown = expanded ? assumptions : assumptions.slice(0, 5);

  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden mb-6">
      <div className="px-5 py-3 bg-emerald-50 border-b border-emerald-100 flex items-center gap-2">
        <Info size={16} className="text-emerald-500" />
        <span className="text-sm font-semibold text-emerald-700">AI Assumptions ({assumptions.length})</span>
        <span className="ml-auto text-xs text-emerald-500">Verify against drawings</span>
      </div>
      <div className="divide-y divide-gray-50">
        {shown.map((a, i) => (
          <div key={i} className="px-5 py-2.5 flex gap-4">
            <span className="text-xs font-mono text-gray-400 w-5 shrink-0">{i + 1}</span>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-[#0a200a]">{a.item_ref}</p>
              <p className="text-xs text-gray-500">{a.what_was_assumed}</p>
            </div>
            <div className="text-xs text-gray-400 shrink-0 max-w-[200px] text-right">{a.basis}</div>
          </div>
        ))}
      </div>
      {assumptions.length > 5 && (
        <button onClick={() => setExpanded(!expanded)}
          className="w-full py-2 text-xs text-emerald-500 hover:text-emerald-700 font-medium border-t border-gray-100">
          {expanded ? "Show fewer" : `Show all ${assumptions.length} assumptions`}
        </button>
      )}
    </div>
  );
}

function HardwarePanel({ schedule }: { schedule: HardwareScheduleItem[] }) {
  const [expanded, setExpanded] = useState(false);

  if (!schedule || schedule.length === 0) return null;

  const totalHw = schedule.reduce((s, h) => s + h.quantity, 0);

  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden mb-6">
      <div className="px-5 py-3 bg-[#C9A84C]/10 border-b border-[#C9A84C]/20 flex items-center gap-2">
        <Wrench size={16} className="text-[#C9A84C]" />
        <span className="text-sm font-semibold text-[#0a200a]">Hardware Schedule ({totalHw} pcs)</span>
        <span className="ml-auto text-xs text-gray-400">{schedule.length} line items</span>
      </div>
      {expanded && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#C9A84C]/20 text-[#0a200a]">
                {["Hardware Item", "Manufacturer", "Model #", "Finish", "Application", "Qty", "Notes"].map(h => (
                  <th key={h} className="text-left px-3 py-2 font-semibold whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {schedule.map((h, i) => (
                <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-gray-50/50"}>
                  <td className="px-3 py-2 font-medium text-[#0a200a]">{h.item_name}</td>
                  <td className="px-3 py-2 text-gray-500">{h.manufacturer || "—"}</td>
                  <td className="px-3 py-2 text-gray-500">{h.model_number || "—"}</td>
                  <td className="px-3 py-2 text-gray-500">{h.finish || "—"}</td>
                  <td className="px-3 py-2 text-gray-500">{h.application || h.where_used || "—"}</td>
                  <td className="px-3 py-2 text-center font-bold">{h.quantity}</td>
                  <td className="px-3 py-2 text-gray-400">{h.notes || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <button onClick={() => setExpanded(!expanded)}
        className="w-full py-2 text-xs text-[#C9A84C] hover:text-[#0a200a] font-medium border-t border-gray-100">
        {expanded ? "Collapse" : "View hardware schedule"}
      </button>
    </div>
  );
}

function Step4Results({ state, setState, onDownloadPDF, onDownloadExcel, onDownloadCSV, downloading }: {
  state: WizardState;
  setState: React.Dispatch<React.SetStateAction<WizardState>>;
  onDownloadPDF: () => void;
  onDownloadExcel: () => void;
  onDownloadCSV: () => void;
  downloading: { pdf: boolean; excel: boolean; csv: boolean };
}) {
  const [activeTab, setActiveTab] = useState<"summary" | "detail">("summary");
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const levelMap = groupByLevelThenRoom(state.items);
  const totalQ = totalQty(state.items);
  const levelCount = levelMap.size;
  let roomCount = 0;
  for (const [, rm] of levelMap) roomCount += rm.size;
  const stats = confidenceStats(state.items);

  const confColor = { High: "text-emerald-600 bg-emerald-50", Medium: "text-orange-500 bg-orange-50", Low: "text-red-500 bg-red-50" };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-emerald-500 mb-4">
          <CheckCircle2 size={26} className="text-white" />
        </div>
        <h2 className="text-2xl font-bold text-[#0a200a]">Takeoff Complete</h2>
        <p className="text-gray-500 mt-1 text-sm">{state.projectInfo.project_name || state.meta.project_name}</p>
        {state.meta.title_block?.architect && (
          <p className="text-xs text-gray-400 mt-1">Architect: {state.meta.title_block.architect} | Sheets: {state.meta.sheets_analyzed || "—"}</p>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
        {[
          { label: "Line Items", value: state.items.length, icon: Package },
          { label: "Total Qty", value: totalQ.toLocaleString(), icon: Layers },
          { label: "Levels / Areas", value: `${levelCount} / ${roomCount}`, icon: Building2 },
          { label: "Confidence", value: state.meta.drawing_confidence,
            icon: Shield, extra: confColor[state.meta.drawing_confidence] },
          { label: "Sheets", value: state.meta.sheets_analyzed || "—", icon: FileText },
        ].map(({ label, value, icon: Icon, extra }) => (
          <div key={label} className="bg-white border border-gray-100 rounded-xl p-4 text-center shadow-sm">
            <Icon size={18} className="text-[#C9A84C] mx-auto mb-1" />
            <p className={`text-xl font-bold ${extra || "text-[#0a200a]"}`}>{value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2 mb-6">
        <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-3 text-center">
          <p className="text-lg font-bold text-emerald-600">{stats.high}</p>
          <p className="text-xs text-emerald-600 font-medium">High Confidence</p>
        </div>
        <div className="bg-orange-50 border border-orange-100 rounded-lg p-3 text-center">
          <p className="text-lg font-bold text-orange-500">{stats.medium}</p>
          <p className="text-xs text-orange-500 font-medium">Medium Confidence</p>
        </div>
        <div className="bg-red-50 border border-red-100 rounded-lg p-3 text-center">
          <p className="text-lg font-bold text-red-600">{stats.low}</p>
          <p className="text-xs text-red-600 font-medium">Low — Verify</p>
        </div>
      </div>

      {state.meta.executive_summary && (
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm mb-6 overflow-hidden">
          <div className="px-5 py-3 bg-[#0a200a]/5 border-b border-gray-100 flex items-center gap-2">
            <FileText size={16} className="text-[#C9A84C]" />
            <span className="text-sm font-semibold text-[#0a200a]">Executive Summary</span>
          </div>
          <div className="px-5 py-4 text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">{state.meta.executive_summary}</div>
        </div>
      )}

      {state.meta.general_millwork_notes && (
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm mb-6 overflow-hidden">
          <div className="px-5 py-3 bg-[#0a200a]/5 border-b border-gray-100 flex items-center gap-2">
            <Wrench size={16} className="text-[#C9A84C]" />
            <span className="text-sm font-semibold text-[#0a200a]">General Millwork Notes</span>
          </div>
          <div className="px-5 py-4 text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">{state.meta.general_millwork_notes}</div>
        </div>
      )}

      <MissingInfoPanel alerts={state.meta.missing_info_alerts} />
      <AssumptionsPanel assumptions={state.meta.assumptions} />
      <HardwarePanel schedule={state.meta.hardware_schedule} />

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <button onClick={onDownloadPDF} disabled={downloading.pdf}
          className="flex-1 flex items-center justify-center gap-3 py-4 bg-[#0a200a] text-white rounded-xl font-semibold
            hover:bg-[#0a200a]/90 disabled:opacity-60 transition-all shadow-sm">
          {downloading.pdf ? <Loader2 size={18} className="animate-spin" /> : <FileText size={18} />}
          {downloading.pdf ? "Generating PDF…" : "Download PDF Report"}
        </button>
        <button onClick={onDownloadExcel} disabled={downloading.excel}
          className="flex-1 flex items-center justify-center gap-3 py-4 bg-[#C9A84C] text-[#0a200a] rounded-xl font-semibold
            hover:bg-[#C9A84C]/90 disabled:opacity-60 transition-all shadow-sm">
          {downloading.excel ? <Loader2 size={18} className="animate-spin" /> : <FileSpreadsheet size={18} />}
          {downloading.excel ? "Generating Excel…" : "Download Excel BOM"}
        </button>
        <button onClick={onDownloadCSV} disabled={downloading.csv}
          className="flex items-center justify-center gap-2 py-4 px-6 border-2 border-gray-200 text-gray-600 rounded-xl font-semibold
            hover:border-[#0a200a] hover:text-[#0a200a] disabled:opacity-60 transition-all">
          {downloading.csv ? <Loader2 size={18} className="animate-spin" /> : <FileDown size={18} />}
          {downloading.csv ? "Exporting…" : "CSV"}
        </button>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="flex border-b border-gray-100">
          {(["summary", "detail"] as const).map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`flex-1 py-3 text-sm font-semibold capitalize transition-all
                ${activeTab === tab ? "text-[#0a200a] border-b-2 border-[#C9A84C]" : "text-gray-400 hover:text-gray-600"}`}>
              {tab === "summary" ? "Summary by Area" : "Item Detail"}
            </button>
          ))}
        </div>

        {activeTab === "summary" ? (
          <div className="p-4">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#0a200a] text-white">
                  <th className="text-left px-4 py-2.5 rounded-tl-lg text-xs font-semibold">Level</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold">Room / Area</th>
                  <th className="text-center px-4 py-2.5 text-xs font-semibold">Items</th>
                  <th className="text-center px-4 py-2.5 text-xs font-semibold">Total Qty</th>
                  <th className="text-center px-4 py-2.5 text-xs font-semibold">% of Scope</th>
                  <th className="text-center px-4 py-2.5 rounded-tr-lg text-xs font-semibold">High Conf.</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  let rowIdx = 0;
                  const rows: React.ReactNode[] = [];
                  for (const [level, roomMap] of levelMap) {
                    for (const [room, roomItems] of roomMap) {
                      const qty = totalQty(roomItems);
                      const pct = totalQ ? ((qty / totalQ) * 100).toFixed(1) : "0";
                      const highConf = roomItems.filter(it => (it.confidence || "Medium") === "High").length;
                      rows.push(
                        <tr key={`${level}-${room}`} className={rowIdx % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                          <td className="px-4 py-2.5 text-[#0a200a] font-semibold">{level}</td>
                          <td className="px-4 py-2.5 text-[#0a200a] font-medium">{room}</td>
                          <td className="px-4 py-2.5 text-center text-gray-600">{roomItems.length}</td>
                          <td className="px-4 py-2.5 text-center text-gray-600">{qty}</td>
                          <td className="px-4 py-2.5 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <div className="w-16 bg-gray-100 rounded-full h-1.5">
                                <div className="bg-[#C9A84C] h-1.5 rounded-full" style={{ width: `${pct}%` }} />
                              </div>
                              <span className="text-xs text-gray-500">{pct}%</span>
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            <span className="text-xs font-bold text-emerald-600">{highConf}/{roomItems.length}</span>
                          </td>
                        </tr>
                      );
                      rowIdx++;
                    }
                  }
                  return rows;
                })()}
                <tr className="bg-[#C9A84C]/10 font-bold border-t-2 border-[#C9A84C]">
                  <td className="px-4 py-2.5 text-[#0a200a]" colSpan={2}>TOTAL</td>
                  <td className="px-4 py-2.5 text-center text-[#0a200a]">{state.items.length}</td>
                  <td className="px-4 py-2.5 text-center text-[#0a200a]">{totalQ}</td>
                  <td className="px-4 py-2.5 text-center text-[#0a200a]">100%</td>
                  <td className="px-4 py-2.5 text-center text-emerald-600">{stats.high}/{state.items.length}</td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {Array.from(levelMap).map(([level, roomMap]) => (
              <div key={level}>
                <div className="px-5 py-2.5 bg-[#0a200a]/5 border-b border-gray-100">
                  <span className="text-xs font-bold text-[#0a200a] uppercase tracking-widest">▸ {level}</span>
                </div>
                {Array.from(roomMap).map(([room, roomItems]) => {
                  const key = `${level}::${room}`;
                  return (
                    <div key={key}>
                      <button
                        onClick={() => setExpandedKey(expandedKey === key ? null : key)}
                        className="w-full flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-[#0a200a] text-sm">{room}</span>
                          {roomItems[0]?.room_number && (
                            <span className="text-xs text-gray-500">#{roomItems[0].room_number}</span>
                          )}
                          <span className="text-xs bg-[#0a200a]/10 text-[#0a200a] px-2 py-0.5 rounded-full font-medium">
                            {roomItems.length} items
                          </span>
                        </div>
                        <ChevronRight size={14} className={`text-gray-400 transition-transform ${expandedKey === key ? "rotate-90" : ""}`} />
                      </button>

                      {expandedKey === key && (
                        <div className="overflow-x-auto bg-gray-50">
                          <table className="w-full text-xs min-w-[1200px]">
                            <thead>
                              <tr className="bg-[#C9A84C]/20 text-[#0a200a]">
                                {["#", "Millwork Item", "Description", "Material", "Finish", "Hardware", "Qty", "Dims", "Unit", "Fab. Type", "Conf.", "Dwg Ref"].map(h => (
                                  <th key={h} className="text-left px-3 py-2.5 font-semibold whitespace-nowrap">{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {roomItems.map((item, i) => (
                                <tr key={i} className={`${i % 2 === 0 ? "bg-white" : "bg-gray-50/50"} ${item.revision_flag ? "border-l-2 border-l-orange-400" : ""} align-top`}>
                                  <td className="px-3 py-2.5 text-gray-400 font-mono">{item.item_number || i + 1}</td>
                                  <td className="px-3 py-2.5 font-medium text-[#0a200a] min-w-[120px]">
                                    {item.item_name}
                                    {item.revision_flag && <span className="ml-1 text-orange-500 text-xs font-bold">REV</span>}
                                    {item.scope_of_work && <div className="text-[10px] text-gray-400 mt-0.5">{item.scope_of_work}</div>}
                                  </td>
                                  <td className="px-3 py-2.5 text-gray-600 min-w-[160px] max-w-[240px] whitespace-normal leading-snug">{item.description || "—"}</td>
                                  <td className="px-3 py-2.5 text-gray-600 min-w-[100px] whitespace-normal">{item.material}</td>
                                  <td className="px-3 py-2.5 text-gray-600 min-w-[90px] whitespace-normal">{item.finish}</td>
                                  <td className="px-3 py-2.5 text-gray-600 min-w-[100px] max-w-[160px] whitespace-normal leading-snug">{item.hardware || "—"}</td>
                                  <td className="px-3 py-2.5 text-center font-bold text-[#0a200a]">{item.quantity}</td>
                                  <td className="px-3 py-2.5 text-gray-500 font-mono whitespace-nowrap">{dimStr(item)}</td>
                                  <td className="px-3 py-2.5 text-center text-gray-500">{item.unit}</td>
                                  <td className="px-3 py-2.5">
                                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                                      item.fabrication_type === "Custom Fabrication" ? "bg-purple-100 text-purple-700" :
                                      item.fabrication_type === "Off-the-Shelf" ? "bg-green-100 text-green-700" :
                                      item.fabrication_type === "Modified Standard" ? "bg-blue-100 text-blue-700" :
                                      "bg-gray-100 text-gray-500"
                                    }`}>
                                      {item.fabrication_type || "—"}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2.5">
                                    <ConfidenceBadge level={item.confidence || "Medium"} />
                                  </td>
                                  <td className="px-3 py-2.5 text-gray-400 text-[10px] whitespace-normal">{[item.sheet_ref, item.section_detail_ref].filter(Boolean).join(" / ") || "—"}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      <TrainingUpload
        serviceType="takeoff"
        projectName={state.meta?.project_name || state.projectInfo?.project_name}
        originalResult={{ items: state.items, meta: state.meta }}
      />

      <div className="mt-6 text-center">
        <button onClick={() => setState({ ...INITIAL_STATE })}
          className="text-sm text-gray-400 hover:text-[#0a200a] transition-colors underline underline-offset-2">
          Start a new takeoff
        </button>
      </div>
    </div>
  );
}

export default function Takeoff() {
  const [, navigate] = useLocation();
  const [state, setState] = useState<WizardState>(INITIAL_STATE);
  const [downloading, setDownloading] = useState({ pdf: false, excel: false, csv: false });
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = () => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
  };

  const handleAnalyse = async () => {
    setState(s => ({ ...s, step: 3, progress: 2, currentStep: "Uploading drawings…", error: "" }));

    try {
      const fd = new FormData();
      fd.append("client_name", state.projectInfo.client_name);
      fd.append("project_name", state.projectInfo.project_name);
      fd.append("awi_grade", state.projectInfo.awi_grade);
      fd.append("notes", state.projectInfo.notes);
      fd.append("project_type", state.projectInfo.project_type);
      fd.append("building_type", state.projectInfo.building_type);
      fd.append("scope_inclusions", JSON.stringify(state.projectInfo.scope_inclusions));
      fd.append("scope_exclusions", state.projectInfo.scope_exclusions);
      fd.append("architect_name", state.projectInfo.architect_name);
      fd.append("general_contractor", state.projectInfo.general_contractor);
      fd.append("bid_date", state.projectInfo.bid_date);
      fd.append("project_address", state.projectInfo.project_address);
      fd.append("square_footage", state.projectInfo.square_footage);
      fd.append("num_floors", state.projectInfo.num_floors);
      fd.append("drawing_scale", state.projectInfo.drawing_scale);
      if (state.projectInfo.linked_project_id) {
        fd.append("linked_project_id", String(state.projectInfo.linked_project_id));
      }
      if (state.projectInfo.user_prompt) {
        fd.append("user_prompt", state.projectInfo.user_prompt);
      }
      state.files.forEach(f => fd.append("files", f));

      const res = await fetch(`${BASE_URL}/api/takeoff/analyse`, { method: "POST", body: fd });
      const { jobId, error } = await res.json();
      if (!res.ok || error) throw new Error(error || "Failed to start analysis");

      setState(s => ({ ...s, jobId, progress: 5, currentStep: "Job queued, AI warming up…" }));

      const pollStartTime = Date.now();
      const MAX_POLL_MS = 20 * 60 * 1000;
      pollRef.current = setInterval(async () => {
        if (Date.now() - pollStartTime > MAX_POLL_MS) {
          stopPolling();
          setState(s => ({ ...s, error: "Analysis timed out after 20 minutes. Please retry with fewer or smaller files." }));
          return;
        }
        try {
          const r = await fetch(`${BASE_URL}/api/takeoff/status/${jobId}`);
          const data = await r.json();

          setState(s => ({
            ...s,
            progress: data.progress || s.progress,
            currentStep: data.currentStep || s.currentStep,
            items: data.items || s.items,
          }));

          if (data.status === "complete") {
            stopPolling();
            setState(s => ({
              ...s,
              step: 4,
              items: data.items || [],
              meta: data.meta || s.meta,
              progress: 100,
            }));
          } else if (data.status === "error") {
            stopPolling();
            setState(s => ({ ...s, error: data.error || "Analysis failed" }));
          }
        } catch { /* network blip, keep polling */ }
      }, 2500);

    } catch (err: any) {
      setState(s => ({ ...s, error: err.message || "Upload failed" }));
    }
  };

  const handleDownload = async (type: "pdf" | "excel" | "csv") => {
    setDownloading(d => ({ ...d, [type]: true }));
    try {
      const endpointMap = { pdf: "download-pdf", excel: "download-excel", csv: "download-csv" };
      const endpoint = endpointMap[type];
      const res = await fetch(`${BASE_URL}/api/takeoff/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: state.items, meta: state.meta, projectInfo: state.projectInfo }),
      });
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const name = (state.projectInfo.project_name || "Takeoff").replace(/[^a-zA-Z0-9]/g, "_");
      const extMap = { pdf: "pdf", excel: "xlsx", csv: "csv" };
      a.download = `Bidally_Takeoff_${name}.${extMap[type]}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(`Download failed: ${err.message}`);
    } finally {
      setDownloading(d => ({ ...d, [type]: false }));
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF8]">
      <SEOHead
        title="Online Takeoff — AI-Powered Quantity Extraction"
        description="Upload architectural PDFs and get a detailed item-by-item millwork takeoff with quantities, dimensions, units, and drawing references — extracted by AI in minutes."
        canonical="/takeoff"
      />
      <nav className="bg-[#0a200a] border-b border-[#C9A84C]/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <button onClick={() => navigate("/")} className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-[#C9A84C] rounded flex items-center justify-center">
              <span className="text-[#0a200a] font-black text-[10px]">B</span>
            </div>
            <span className="text-white font-bold text-sm tracking-wide">BID<span className="text-[#C9A84C]">ALLY</span> AI</span>
          </button>
          <div className="hidden sm:flex items-center gap-6">
            {[["Estimator", "/"], ["Takeoff", "/takeoff"], ["Learn", "/learn"]].map(([label, path]) => (
              <button key={label} onClick={() => navigate(path)}
                className={`text-xs font-semibold uppercase tracking-widest transition-colors
                  ${path === "/takeoff" ? "text-[#C9A84C]" : "text-gray-400 hover:text-white"}`}>
                {label}
              </button>
            ))}
          </div>
          <button onClick={() => navigate("/account")}
            className="text-xs text-gray-400 hover:text-white transition-colors font-medium">
            Account
          </button>
        </div>
      </nav>

      {state.step === 1 && (
        <div className="bg-[#0a200a] py-14 px-4">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-[#C9A84C]/15 border border-[#C9A84C]/30 rounded-full px-4 py-1.5 mb-5">
              <Zap size={13} className="text-[#C9A84C]" />
              <span className="text-[#C9A84C] text-xs font-semibold uppercase tracking-wider">Free Tool — AI-Powered</span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-black text-white mb-4 leading-tight">
              Millwork Quantity<br />
              <span className="text-[#C9A84C]">Takeoff Generator</span>
            </h1>
            <p className="text-gray-300 text-lg mb-8 max-w-xl mx-auto leading-relaxed">
              Upload architectural PDFs and get a complete millwork takeoff — every cabinet, countertop, trim piece, and hardware item extracted with confidence scoring.
            </p>
            <div className="flex flex-wrap justify-center gap-3 mb-2">
              {["PDF Takeoff Report", "Excel BOM + CSV", "Confidence Scoring", "Hardware Schedule", "Missing Info Alerts"].map(b => (
                <span key={b} className="flex items-center gap-1.5 bg-white/10 text-white text-xs px-3 py-1.5 rounded-full font-medium">
                  <CheckCircle2 size={12} className="text-[#C9A84C]" /> {b}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="max-w-5xl mx-auto px-4 py-10">
        {state.step === 1 && (
          <SetupPromoBanner variant="compact" className="max-w-3xl mx-auto mb-6" />
        )}
        {state.step !== 3 && <StepBar current={state.step} />}

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          {state.step === 1 && <Step1Info state={state} setState={setState} />}
          {state.step === 2 && <Step2Upload state={state} setState={setState} onAnalyse={handleAnalyse} />}
          {state.step === 3 && <Step3Analysis state={state} />}
          {state.step === 4 && (
            <Step4Results
              state={state}
              setState={setState}
              onDownloadPDF={() => handleDownload("pdf")}
              onDownloadExcel={() => handleDownload("excel")}
              onDownloadCSV={() => handleDownload("csv")}
              downloading={downloading}
            />
          )}
        </div>
      </div>
    </div>
  );
}
