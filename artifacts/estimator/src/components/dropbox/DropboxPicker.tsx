import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui";
import { Loader2, Folder, FileText, ChevronLeft, X, Link2, AlertTriangle } from "lucide-react";

const API_BASE = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/api`;

type Entry = { name: string; path: string; type: "file" | "folder"; size?: number; modified?: string };
type ImportedFile = { name: string; type: string; size: number; data: string };

function guessMime(name: string): string {
  const ext = name.toLowerCase().split(".").pop() || "";
  if (ext === "pdf") return "application/pdf";
  if (ext === "png") return "image/png";
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "webp") return "image/webp";
  if (ext === "tif" || ext === "tiff") return "image/tiff";
  if (ext === "bmp") return "image/bmp";
  if (ext === "xlsx" || ext === "xls") return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  return "application/octet-stream";
}

export function DropboxPicker({
  onClose,
  onImported,
  accept,
}: {
  onClose: () => void;
  onImported: (files: ImportedFile[]) => void;
  accept?: RegExp;
}) {
  const [path, setPath] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [importing, setImporting] = useState(false);

  const load = useCallback(async (p: string) => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`${API_BASE}/dropbox/files?path=${encodeURIComponent(p)}`, { credentials: "include" });
      const data = await r.json();
      if (!r.ok) {
        setError(data.error || "Could not load Dropbox folder");
        setEntries([]);
      } else {
        setEntries(data.entries || []);
      }
    } catch {
      setError("Network error talking to Dropbox");
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(path); }, [path, load]);

  const goUp = () => {
    if (!path) return;
    const parts = path.split("/").filter(Boolean);
    parts.pop();
    setPath(parts.length ? "/" + parts.join("/") : "");
    setSelected(new Set());
  };

  const enterFolder = (e: Entry) => { setPath(e.path); setSelected(new Set()); };

  const toggle = (p: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(p)) next.delete(p); else next.add(p);
      return next;
    });
  };

  const importSelected = async () => {
    if (selected.size === 0) return;
    setImporting(true);
    setError(null);
    try {
      const results: ImportedFile[] = [];
      for (const p of selected) {
        const r = await fetch(`${API_BASE}/dropbox/import`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: p }),
        });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || `Failed to import ${p}`);
        results.push({
          name: data.name,
          type: guessMime(data.name),
          size: data.size,
          data: `data:${guessMime(data.name)};base64,${data.base64}`,
        });
      }
      onImported(results);
      onClose();
    } catch (e: any) {
      setError(e?.message || "Import failed");
    } finally {
      setImporting(false);
    }
  };

  const filtered = accept ? entries.filter(e => e.type === "folder" || accept.test(e.name)) : entries;

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <Link2 className="w-5 h-5 text-secondary" />
            <h3 className="font-display font-bold text-primary">Import from Dropbox</h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-primary"><X className="w-5 h-5" /></button>
        </div>

        <div className="flex items-center gap-2 px-4 py-2 border-b bg-muted/30">
          <Button variant="ghost" size="sm" onClick={goUp} disabled={!path} className="gap-1">
            <ChevronLeft className="w-3 h-3" /> Up
          </Button>
          <div className="text-xs text-muted-foreground font-mono truncate">/{path.replace(/^\//, "") || ""}</div>
        </div>

        <div className="flex-1 overflow-auto p-2 min-h-[280px]">
          {loading ? (
            <div className="flex items-center justify-center h-40 text-muted-foreground gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading…
            </div>
          ) : error ? (
            <div className="flex items-start gap-2 p-3 m-2 rounded-lg bg-red-50 border border-red-200 text-red-900 text-sm">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <div>{error}</div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex items-center justify-center h-40 text-sm text-muted-foreground">Folder is empty.</div>
          ) : (
            <ul className="divide-y">
              {filtered.map(e => (
                <li key={e.path}>
                  {e.type === "folder" ? (
                    <button onClick={() => enterFolder(e)} className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-muted/40 text-left">
                      <Folder className="w-4 h-4 text-secondary" />
                      <span className="text-sm text-primary">{e.name}</span>
                    </button>
                  ) : (
                    <label className="flex items-center gap-3 px-3 py-2.5 hover:bg-muted/40 cursor-pointer">
                      <input type="checkbox" checked={selected.has(e.path)} onChange={() => toggle(e.path)} />
                      <FileText className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm text-primary flex-1">{e.name}</span>
                      {e.size != null && <span className="text-xs text-muted-foreground">{(e.size / 1024).toFixed(0)} KB</span>}
                    </label>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between p-4 border-t bg-muted/20">
          <div className="text-xs text-muted-foreground">{selected.size} selected</div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
            <Button variant="secondary" size="sm" onClick={importSelected} disabled={selected.size === 0 || importing} className="gap-1.5">
              {importing && <Loader2 className="w-3 h-3 animate-spin" />}
              Import {selected.size > 0 ? `(${selected.size})` : ""}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
