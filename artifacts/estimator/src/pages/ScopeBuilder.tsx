import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button, Card, CardContent } from "@/components/ui";
import {
  ArrowLeft, Plus, Sparkles, Trash2, Search, Loader2, ChevronRight, ChevronDown,
  Home as HomeIcon, Layers, Building2, DollarSign,
} from "lucide-react";

// ---------------- Types ----------------
interface Product {
  productId: string;
  description: string;
  category: string;
  subCategory: string | null;
  cabinetClass: string;
  doorStyle: string;
  materialClass: string;
  awiGrade: string;
}
interface LineItem {
  id: string;
  productId: string;
  description: string;
  qty: number;
  awiGrade: string;
}
interface Room {
  id: string;
  name: string;
  lineItems: LineItem[];
}
interface Floor {
  id: string;
  name: string;
  rooms: Room[];
}
interface ProjectState {
  name: string;
  projectType: string;
  awiGrade: string;
  laborZone: string;
  isUnion: boolean;
  isPrevailingWage: boolean;
  isRush: boolean;
  cabinetMarkupPct: number;
  floors: Floor[];
}
interface CalcSummary {
  totalMaterial: number; totalHardware: number; totalFinish: number;
  totalAccessories: number; totalLabor: number; totalBuyout: number;
  totalCabinetSell: number; grandTotal: number;
}

const PROJECT_TYPES = [
  "Hospitality", "Residential", "Healthcare", "Education",
  "Retail", "Commercial Office", "Specialty",
];
const AWI_GRADES = ["Economy", "Custom", "Premium", "Architectural Premium"];
const LABOR_ZONES = [
  "Major Metro NE/CA", "Standard Midwest", "Rural Areas",
  "Right-to-Work States", "International (Mexico)", "International (Asia)",
];

const uid = () => Math.random().toString(36).slice(2, 10);
const fmt = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

// ---------------- API helpers ----------------
async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

// ---------------- Main Page ----------------
export default function ScopeBuilder() {
  const [showWizard, setShowWizard] = useState(true);
  const [project, setProject] = useState<ProjectState | null>(null);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  // Live cost calc — debounced via React Query staleTime
  const calcBody = useMemo(() => {
    if (!project) return null;
    const lineItems = project.floors.flatMap((f) =>
      f.rooms.flatMap((r) =>
        r.lineItems.map((li) => ({
          productId: li.productId,
          qty: li.qty,
          roomId: r.id,
          floorId: f.id,
          overrides: { awiGrade: li.awiGrade },
        })),
      ),
    );
    return {
      projectSettings: {
        laborZone: project.laborZone,
        isUnion: project.isUnion,
        isPrevailingWage: project.isPrevailingWage,
        isRush: project.isRush,
        complexityMultiplier: 1.0,
        cabinetMarkupPct: project.cabinetMarkupPct,
      },
      lineItems,
      buyouts: [],
    };
  }, [project]);

  const { data: calcData, isFetching: calcLoading } = useQuery({
    queryKey: ["calc-project", calcBody],
    enabled: !!calcBody && (calcBody.lineItems?.length ?? 0) > 0,
    queryFn: async () =>
      api<{ ok: boolean; summary: CalcSummary }>(`/api/estimate/calculate-project`, {
        method: "POST",
        body: JSON.stringify(calcBody),
      }),
    staleTime: 1000,
  });

  // ---------------- Mutators ----------------
  const addFloor = () => {
    if (!project) return;
    const f: Floor = { id: uid(), name: `Floor ${project.floors.length + 1}`, rooms: [] };
    setProject({ ...project, floors: [...project.floors, f] });
    setExpanded({ ...expanded, [f.id]: true });
  };
  const addRoom = (floorId: string) => {
    if (!project) return;
    const room: Room = { id: uid(), name: "New Room", lineItems: [] };
    setProject({
      ...project,
      floors: project.floors.map((f) =>
        f.id === floorId ? { ...f, rooms: [...f.rooms, room] } : f,
      ),
    });
    setActiveRoomId(room.id);
    setExpanded({ ...expanded, [floorId]: true });
  };
  const removeNode = (kind: "floor" | "room" | "line", id: string) => {
    if (!project) return;
    if (kind === "floor") {
      setProject({ ...project, floors: project.floors.filter((f) => f.id !== id) });
    } else if (kind === "room") {
      setProject({
        ...project,
        floors: project.floors.map((f) => ({ ...f, rooms: f.rooms.filter((r) => r.id !== id) })),
      });
      if (activeRoomId === id) setActiveRoomId(null);
    } else {
      setProject({
        ...project,
        floors: project.floors.map((f) => ({
          ...f,
          rooms: f.rooms.map((r) => ({ ...r, lineItems: r.lineItems.filter((li) => li.id !== id) })),
        })),
      });
    }
  };
  const renameNode = (kind: "floor" | "room", id: string, name: string) => {
    if (!project) return;
    if (kind === "floor") {
      setProject({
        ...project,
        floors: project.floors.map((f) => (f.id === id ? { ...f, name } : f)),
      });
    } else {
      setProject({
        ...project,
        floors: project.floors.map((f) => ({
          ...f,
          rooms: f.rooms.map((r) => (r.id === id ? { ...r, name } : r)),
        })),
      });
    }
  };
  const addLineItem = (roomId: string, p: Product, qty = 1) => {
    if (!project) return;
    setProject({
      ...project,
      floors: project.floors.map((f) => ({
        ...f,
        rooms: f.rooms.map((r) =>
          r.id === roomId
            ? {
                ...r,
                lineItems: [
                  ...r.lineItems,
                  { id: uid(), productId: p.productId, description: p.description, qty, awiGrade: project.awiGrade },
                ],
              }
            : r,
        ),
      })),
    });
  };
  const updateLine = (lineId: string, patch: Partial<LineItem>) => {
    if (!project) return;
    setProject({
      ...project,
      floors: project.floors.map((f) => ({
        ...f,
        rooms: f.rooms.map((r) => ({
          ...r,
          lineItems: r.lineItems.map((li) => (li.id === lineId ? { ...li, ...patch } : li)),
        })),
      })),
    });
  };

  // ---------------- Render ----------------
  const activeRoom = project?.floors
    .flatMap((f) => f.rooms)
    .find((r) => r.id === activeRoomId);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <Link href="/">
              <Button variant="ghost" size="sm" data-testid="button-back">
                <ArrowLeft className="w-4 h-4 mr-1" /> Back
              </Button>
            </Link>
            <h1 className="text-2xl font-bold mt-2" data-testid="text-scope-title">
              {project?.name ?? "New Estimate"}
            </h1>
            {project && (
              <p className="text-sm text-muted-foreground">
                {project.projectType} · {project.awiGrade} · {project.laborZone}
                {project.isUnion ? " · Union" : ""}
                {project.isPrevailingWage ? " · Prevailing Wage" : ""}
                {project.isRush ? " · RUSH" : ""}
              </p>
            )}
          </div>
          {project && (
            <Button onClick={() => setShowWizard(true)} variant="outline" data-testid="button-edit-project">
              Edit Project
            </Button>
          )}
        </div>

        {!project ? (
          <Card>
            <CardContent className="p-10 text-center">
              <Sparkles className="w-12 h-12 mx-auto text-secondary mb-3" />
              <h2 className="text-xl font-semibold mb-2">Start a new estimate</h2>
              <p className="text-muted-foreground mb-4">
                Pick a project type, AWI grade, and labor zone — or let AI generate a starter scope from a description.
              </p>
              <Button onClick={() => setShowWizard(true)} data-testid="button-create-project">
                <Plus className="w-4 h-4 mr-1" /> Create Project
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <ProjectTree
              project={project}
              expanded={expanded}
              setExpanded={setExpanded}
              activeRoomId={activeRoomId}
              setActiveRoomId={setActiveRoomId}
              onAddFloor={addFloor}
              onAddRoom={addRoom}
              onRemove={removeNode}
              onRename={renameNode}
            />
            <RoomDetail
              key={activeRoomId ?? "empty"}
              room={activeRoom ?? null}
              project={project}
              onAddLine={(p) => activeRoom && addLineItem(activeRoom.id, p)}
              onUpdateLine={updateLine}
              onRemoveLine={(id) => removeNode("line", id)}
            />
            <CostSummary summary={calcData?.summary} loading={calcLoading} project={project} />
          </div>
        )}
      </main>
      <Footer />
      {showWizard && (
        <CreateProjectModal
          initial={project}
          onClose={() => setShowWizard(false)}
          onCreate={(p) => {
            setProject(p);
            setShowWizard(false);
            setActiveRoomId(p.floors[0]?.rooms[0]?.id ?? null);
            const exp: Record<string, boolean> = {};
            p.floors.forEach((f) => { exp[f.id] = true; });
            setExpanded(exp);
          }}
        />
      )}
    </div>
  );
}

// ---------------- Project Tree ----------------
function ProjectTree({
  project, expanded, setExpanded, activeRoomId, setActiveRoomId,
  onAddFloor, onAddRoom, onRemove, onRename,
}: {
  project: ProjectState;
  expanded: Record<string, boolean>;
  setExpanded: (e: Record<string, boolean>) => void;
  activeRoomId: string | null;
  setActiveRoomId: (id: string | null) => void;
  onAddFloor: () => void;
  onAddRoom: (floorId: string) => void;
  onRemove: (kind: "floor" | "room" | "line", id: string) => void;
  onRename: (kind: "floor" | "room", id: string, name: string) => void;
}) {
  return (
    <Card className="lg:col-span-3">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold flex items-center gap-1">
            <Building2 className="w-4 h-4" /> Project Tree
          </h3>
          <Button size="sm" variant="outline" onClick={onAddFloor} data-testid="button-add-floor">
            <Plus className="w-3 h-3 mr-1" /> Floor
          </Button>
        </div>
        {project.floors.length === 0 && (
          <p className="text-xs text-muted-foreground">No floors yet — add one above.</p>
        )}
        <div className="space-y-1">
          {project.floors.map((f) => {
            const open = expanded[f.id] ?? true;
            return (
              <div key={f.id} className="text-sm">
                <div className="flex items-center gap-1 group">
                  <button
                    onClick={() => setExpanded({ ...expanded, [f.id]: !open })}
                    className="p-0.5 hover:bg-muted rounded"
                    data-testid={`toggle-floor-${f.id}`}
                  >
                    {open ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                  </button>
                  <Layers className="w-3 h-3 text-muted-foreground" />
                  <input
                    className="flex-1 bg-transparent border-b border-transparent hover:border-border focus:border-secondary outline-none px-1"
                    value={f.name}
                    onChange={(e) => onRename("floor", f.id, e.target.value)}
                    data-testid={`input-floor-name-${f.id}`}
                  />
                  <button
                    onClick={() => onAddRoom(f.id)}
                    className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-muted rounded"
                    title="Add room"
                    data-testid={`button-add-room-${f.id}`}
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => onRemove("floor", f.id)}
                    className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-muted rounded text-destructive"
                    title="Remove floor"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                {open &&
                  f.rooms.map((r) => (
                    <div
                      key={r.id}
                      className={`ml-6 flex items-center gap-1 group rounded px-1 ${
                        activeRoomId === r.id ? "bg-secondary/15" : "hover:bg-muted/50"
                      }`}
                    >
                      <HomeIcon className="w-3 h-3 text-muted-foreground" />
                      <input
                        className="flex-1 bg-transparent outline-none py-0.5"
                        value={r.name}
                        onChange={(e) => onRename("room", r.id, e.target.value)}
                        onFocus={() => setActiveRoomId(r.id)}
                        data-testid={`input-room-name-${r.id}`}
                      />
                      <span className="text-xs text-muted-foreground">{r.lineItems.length}</span>
                      <button
                        onClick={() => onRemove("room", r.id)}
                        className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-muted rounded text-destructive"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------- Room Detail ----------------
function RoomDetail({
  room, project, onAddLine, onUpdateLine, onRemoveLine,
}: {
  room: Room | null;
  project: ProjectState;
  onAddLine: (p: Product) => void;
  onUpdateLine: (id: string, patch: Partial<LineItem>) => void;
  onRemoveLine: (id: string) => void;
}) {
  return (
    <Card className="lg:col-span-6">
      <CardContent className="p-4">
        {!room ? (
          <p className="text-sm text-muted-foreground text-center py-12">
            Select a room from the tree, or add one to begin.
          </p>
        ) : (
          <>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold">{room.name}</h3>
              <span className="text-xs text-muted-foreground">{room.lineItems.length} items</span>
            </div>

            <ProductSearch project={project} onPick={onAddLine} />

            <div className="mt-4 space-y-2">
              {room.lineItems.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-6">
                  No line items. Search for a product above.
                </p>
              ) : (
                room.lineItems.map((li) => (
                  <div
                    key={li.id}
                    className="flex items-center gap-2 p-2 border rounded hover:bg-muted/30"
                    data-testid={`line-item-${li.id}`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{li.description}</div>
                      <div className="text-xs text-muted-foreground">{li.productId}</div>
                    </div>
                    <select
                      className="text-xs border rounded px-1 py-0.5 bg-background"
                      value={li.awiGrade}
                      onChange={(e) => onUpdateLine(li.id, { awiGrade: e.target.value })}
                      data-testid={`select-awi-${li.id}`}
                    >
                      {AWI_GRADES.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={li.qty}
                      onChange={(e) =>
                        onUpdateLine(li.id, { qty: Math.max(1, Number(e.target.value) || 1) })
                      }
                      className="w-16 text-sm border rounded px-2 py-0.5 bg-background"
                      data-testid={`input-qty-${li.id}`}
                    />
                    <button
                      onClick={() => onRemoveLine(li.id)}
                      className="p-1 hover:bg-muted rounded text-destructive"
                      data-testid={`button-remove-line-${li.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ---------------- Product Search ----------------
function ProductSearch({
  project, onPick,
}: { project: ProjectState; onPick: (p: Product) => void }) {
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 250);
    return () => clearTimeout(t);
  }, [q]);

  const { data, isFetching } = useQuery({
    queryKey: ["lib-search", debouncedQ, project.projectType],
    queryFn: () =>
      api<{ ok: boolean; items: Product[] }>(
        `/api/library/search?category=${encodeURIComponent(project.projectType)}&limit=10${
          debouncedQ ? `&q=${encodeURIComponent(debouncedQ)}` : ""
        }`,
      ),
    staleTime: 30_000,
  });

  return (
    <div className="border rounded p-2 bg-muted/20">
      <div className="flex items-center gap-2">
        <Search className="w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          placeholder={`Search ${project.projectType} library…`}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="flex-1 bg-transparent outline-none text-sm py-1"
          data-testid="input-product-search"
        />
        {isFetching && <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />}
      </div>
      {data?.items && data.items.length > 0 && (
        <div className="mt-2 max-h-48 overflow-y-auto space-y-1">
          {data.items.map((p) => (
            <button
              key={p.productId}
              onClick={() => onPick(p)}
              className="w-full text-left p-2 hover:bg-background rounded text-xs flex justify-between items-center"
              data-testid={`product-${p.productId}`}
            >
              <span className="truncate">
                <span className="font-mono text-[10px] text-muted-foreground mr-1">{p.productId}</span>
                {p.description}
              </span>
              <Plus className="w-3 h-3 shrink-0" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------- Cost Summary ----------------
function CostSummary({
  summary, loading, project,
}: { summary?: CalcSummary; loading: boolean; project: ProjectState }) {
  const rows: [string, number][] = [
    ["Materials", summary?.totalMaterial ?? 0],
    ["Hardware", summary?.totalHardware ?? 0],
    ["Finish", summary?.totalFinish ?? 0],
    ["Accessories", summary?.totalAccessories ?? 0],
    ["Labor", summary?.totalLabor ?? 0],
    ["Buyouts", summary?.totalBuyout ?? 0],
  ];
  return (
    <Card className="lg:col-span-3 lg:sticky lg:top-4 self-start">
      <CardContent className="p-4">
        <h3 className="font-semibold flex items-center gap-1 mb-3">
          <DollarSign className="w-4 h-4" /> Live Cost
          {loading && <Loader2 className="w-3 h-3 animate-spin ml-1" />}
        </h3>
        <div className="space-y-1 text-sm">
          {rows.map(([l, v]) => (
            <div key={l} className="flex justify-between">
              <span className="text-muted-foreground">{l}</span>
              <span className="font-mono" data-testid={`summary-${l.toLowerCase()}`}>{fmt(v)}</span>
            </div>
          ))}
          <div className="border-t pt-2 mt-2 flex justify-between font-semibold">
            <span>Sub-total Cabinets</span>
            <span className="font-mono" data-testid="summary-cabinets">{fmt(summary?.totalCabinetSell ?? 0)}</span>
          </div>
          <div className="flex justify-between text-lg font-bold pt-2 border-t mt-2">
            <span>Grand Total</span>
            <span className="font-mono text-secondary" data-testid="summary-grand-total">
              {fmt(summary?.grandTotal ?? 0)}
            </span>
          </div>
        </div>
        <div className="mt-4 text-xs text-muted-foreground space-y-1">
          <div>Markup: {(project.cabinetMarkupPct * 100).toFixed(0)}%</div>
          <div>Zone: {project.laborZone}</div>
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------- Create Project Modal ----------------
function CreateProjectModal({
  initial, onClose, onCreate,
}: {
  initial: ProjectState | null;
  onClose: () => void;
  onCreate: (p: ProjectState) => void;
}) {
  const [tab, setTab] = useState<"manual" | "ai">("manual");
  const [state, setState] = useState<ProjectState>(
    initial ?? {
      name: "Untitled Project",
      projectType: "Hospitality",
      awiGrade: "Custom",
      laborZone: "Standard Midwest",
      isUnion: false,
      isPrevailingWage: false,
      isRush: false,
      cabinetMarkupPct: 0.4,
      floors: [{ id: uid(), name: "Floor 1", rooms: [{ id: uid(), name: "Room 1", lineItems: [] }] }],
    },
  );
  const [aiDescription, setAiDescription] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  const runAi = async () => {
    setAiLoading(true);
    setAiError(null);
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const res = await api<{
        ok: boolean;
        requirements: {
          requirement: { cabinetType: string; quantity: number };
          matches: { product: Product }[];
        }[];
      }>(`/api/ai/generate-scope`, {
        method: "POST",
        body: JSON.stringify({
          description: aiDescription,
          projectType: state.projectType,
          awiGrade: state.awiGrade,
          laborZone: state.laborZone,
          isUnion: state.isUnion,
          isPrevailingWage: state.isPrevailingWage,
          isRush: state.isRush,
        }),
        signal: ctrl.signal,
      });
      if (!mountedRef.current || ctrl.signal.aborted) return;
      const room: Room = {
        id: uid(),
        name: "AI-Generated Scope",
        lineItems: res.requirements
          .filter((r) => r.matches[0])
          .map((r) => ({
            id: uid(),
            productId: r.matches[0]!.product.productId,
            description: r.matches[0]!.product.description,
            qty: r.requirement.quantity,
            awiGrade: state.awiGrade,
          })),
      };
      const floor: Floor = { id: uid(), name: "Floor 1", rooms: [room] };
      onCreate({ ...state, floors: [floor] });
    } catch (e) {
      if (ctrl.signal.aborted || !mountedRef.current) return;
      setAiError((e as Error).message);
    } finally {
      if (mountedRef.current && !ctrl.signal.aborted) setAiLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-background rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          <h2 className="text-xl font-bold mb-4">Create Project</h2>
          <div className="flex gap-2 mb-4 border-b">
            <button
              onClick={() => setTab("manual")}
              className={`px-3 py-2 text-sm font-medium border-b-2 ${
                tab === "manual" ? "border-secondary text-foreground" : "border-transparent text-muted-foreground"
              }`}
              data-testid="tab-manual"
            >
              Manual
            </button>
            <button
              onClick={() => setTab("ai")}
              className={`px-3 py-2 text-sm font-medium border-b-2 flex items-center gap-1 ${
                tab === "ai" ? "border-secondary text-foreground" : "border-transparent text-muted-foreground"
              }`}
              data-testid="tab-ai"
            >
              <Sparkles className="w-3 h-3" /> AI Quick-Start
            </button>
          </div>

          <div className="space-y-3">
            <Field label="Project Name">
              <input
                type="text"
                value={state.name}
                onChange={(e) => setState({ ...state, name: e.target.value })}
                className="w-full border rounded px-2 py-1 bg-background"
                data-testid="input-project-name"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Project Type">
                <select
                  value={state.projectType}
                  onChange={(e) => setState({ ...state, projectType: e.target.value })}
                  className="w-full border rounded px-2 py-1 bg-background"
                  data-testid="select-project-type"
                >
                  {PROJECT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="AWI Grade">
                <select
                  value={state.awiGrade}
                  onChange={(e) => setState({ ...state, awiGrade: e.target.value })}
                  className="w-full border rounded px-2 py-1 bg-background"
                  data-testid="select-awi-grade"
                >
                  {AWI_GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Labor Zone">
              <select
                value={state.laborZone}
                onChange={(e) => setState({ ...state, laborZone: e.target.value })}
                className="w-full border rounded px-2 py-1 bg-background"
                data-testid="select-labor-zone"
              >
                {LABOR_ZONES.map((z) => <option key={z} value={z}>{z}</option>)}
              </select>
            </Field>
            <div className="flex gap-4 text-sm">
              <label className="flex items-center gap-1">
                <input type="checkbox" checked={state.isUnion}
                  onChange={(e) => setState({ ...state, isUnion: e.target.checked })}
                  data-testid="checkbox-union" />
                Union
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" checked={state.isPrevailingWage}
                  onChange={(e) => setState({ ...state, isPrevailingWage: e.target.checked })}
                  data-testid="checkbox-pw" />
                Prevailing Wage
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" checked={state.isRush}
                  onChange={(e) => setState({ ...state, isRush: e.target.checked })}
                  data-testid="checkbox-rush" />
                Rush
              </label>
            </div>
            <Field label={`Cabinet Markup (${(state.cabinetMarkupPct * 100).toFixed(0)}%)`}>
              <input
                type="range" min={0} max={1} step={0.05}
                value={state.cabinetMarkupPct}
                onChange={(e) => setState({ ...state, cabinetMarkupPct: Number(e.target.value) })}
                className="w-full"
                data-testid="range-markup"
              />
            </Field>

            {tab === "ai" && (
              <Field label="Describe the project">
                <textarea
                  value={aiDescription}
                  onChange={(e) => setAiDescription(e.target.value)}
                  className="w-full border rounded px-2 py-1 bg-background min-h-[80px]"
                  placeholder="e.g. 5-star hotel guest room with custom headboard, minibar, bathroom vanity, and TV console"
                  data-testid="textarea-ai-description"
                />
                {aiError && <div className="text-xs text-destructive mt-1">{aiError}</div>}
              </Field>
            )}
          </div>

          <div className="flex justify-end gap-2 mt-6">
            <Button variant="ghost" onClick={onClose} data-testid="button-cancel">Cancel</Button>
            {tab === "ai" ? (
              <Button onClick={runAi} disabled={aiLoading || aiDescription.length < 3} data-testid="button-generate-ai">
                {aiLoading ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Sparkles className="w-4 h-4 mr-1" />}
                Generate
              </Button>
            ) : (
              <Button onClick={() => onCreate(state)} data-testid="button-save-project">
                {initial ? "Update" : "Create"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-muted-foreground block mb-1">{label}</span>
      {children}
    </label>
  );
}
