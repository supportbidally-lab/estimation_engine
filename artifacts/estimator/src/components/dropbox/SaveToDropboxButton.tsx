import { useState } from "react";
import { Button } from "@/components/ui";
import { Loader2, Link2, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const API_BASE = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/api`;

export function SaveToDropboxButton({
  downloadUrl,
  filename,
  folder,
  size = "sm",
  variant = "outline",
}: {
  downloadUrl: string;
  filename: string;
  folder?: string;
  size?: "sm" | "lg";
  variant?: "outline" | "secondary" | "ghost";
}) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      const r = await fetch(`${API_BASE}/dropbox/export`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ downloadUrl, filename, folder: folder || "Bidally" }),
      });
      const data = await r.json();
      if (r.status === 409) {
        toast({ title: "Connect Dropbox first", description: "Open Account → Settings to link Dropbox.", variant: "destructive" });
        return;
      }
      if (r.status === 503) {
        toast({ title: "Dropbox not enabled", description: data.error, variant: "destructive" });
        return;
      }
      if (!r.ok) {
        toast({ title: "Save failed", description: data.error || "Could not save to Dropbox", variant: "destructive" });
        return;
      }
      toast({ title: "Saved to Dropbox", description: data.path });
      setDone(true);
      setTimeout(() => setDone(false), 2500);
    } catch (e: any) {
      toast({ title: "Save failed", description: e?.message || "Network error", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button variant={variant} size={size} onClick={save} disabled={busy} className="gap-1.5">
      {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : done ? <CheckCircle className="w-3 h-3 text-emerald-600" /> : <Link2 className="w-3 h-3" />}
      {done ? "Saved" : "Save to Dropbox"}
    </Button>
  );
}
