import { useEffect, useState, useCallback } from "react";
import { Button, Card, CardContent } from "@/components/ui";
import { Loader2, Link2, Unlink, CheckCircle, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const API_BASE = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/api`;

type Status = { connected: boolean; accountEmail: string | null; configured: boolean };

export function DropboxConnectCard({ returnTo }: { returnTo?: string }) {
  const { toast } = useToast();
  const [status, setStatus] = useState<Status | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const r = await fetch(`${API_BASE}/dropbox/status`, { credentials: "include" });
      if (r.status === 401) { setStatus(null); return; }
      setStatus(await r.json());
    } catch {
      setStatus(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const url = new URL(window.location.href);
    if (url.searchParams.get("dropbox") === "connected") {
      toast({ title: "Dropbox connected", description: "Your Dropbox account is now linked." });
      url.searchParams.delete("dropbox");
      window.history.replaceState({}, "", url.toString());
    } else if (url.searchParams.get("dropbox") === "error") {
      toast({ title: "Dropbox connection failed", variant: "destructive" });
      url.searchParams.delete("dropbox");
      window.history.replaceState({}, "", url.toString());
    }
  }, [refresh, toast]);

  const connect = () => {
    const ret = returnTo || window.location.pathname + window.location.search;
    window.location.href = `${API_BASE}/dropbox/connect?returnTo=${encodeURIComponent(ret)}`;
  };

  const disconnect = async () => {
    setBusy(true);
    try {
      const r = await fetch(`${API_BASE}/dropbox/disconnect`, { method: "POST", credentials: "include" });
      if (r.ok) {
        toast({ title: "Dropbox disconnected" });
        await refresh();
      } else {
        toast({ title: "Could not disconnect", variant: "destructive" });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="font-display font-bold text-primary mb-1 flex items-center gap-2">
          <Link2 className="w-5 h-5 text-secondary" /> Dropbox
        </h3>
        <p className="text-xs text-muted-foreground mb-4">
          Connect your Dropbox to import drawings and save reports directly from Bidally.
        </p>
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" /> Checking status…
          </div>
        ) : !status?.configured ? (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-sm">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <div>Dropbox is not yet enabled on this Bidally instance. Please contact the operator.</div>
          </div>
        ) : status.connected ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              <span className="text-primary font-medium">Connected</span>
              {status.accountEmail && (
                <span className="text-muted-foreground">· {status.accountEmail}</span>
              )}
            </div>
            <Button variant="outline" size="sm" onClick={disconnect} disabled={busy} className="gap-1.5">
              {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Unlink className="w-3 h-3" />}
              Disconnect
            </Button>
          </div>
        ) : (
          <Button variant="secondary" size="sm" onClick={connect} className="gap-1.5">
            <Link2 className="w-3 h-3" /> Connect Dropbox
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
