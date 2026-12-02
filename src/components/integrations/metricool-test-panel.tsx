"use client";

// Small client island: calls the test API route and renders the honest result.
import { useState } from "react";
import { Loader2, PlugZap } from "lucide-react";
import { useDashboardLanguage } from "@/components/layout/dashboard-language";
import { Badge } from "@/components/ui/badge";
import { adminFr } from "@/lib/admin/admin-fr";
import { METRICOOL_STATE_LABELS, metricoolToneForState } from "@/lib/integrations/metricool/status";
import type { MetricoolConnectionState } from "@/lib/integrations/metricool/types";

interface TestResponse {
  state: MetricoolConnectionState;
  message: string;
  httpStatus?: number;
  dbUpdated?: boolean;
}

export function MetricoolTestPanel() {
  const fr = useDashboardLanguage() === "fr";
  const [result, setResult] = useState<TestResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  async function runTest() {
    setLoading(true);
    setFailed(false);
    try {
      const res = await fetch("/api/integrations/metricool/test", { method: "POST" });
      setResult((await res.json()) as TestResponse);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <button
        onClick={runTest}
        disabled={loading}
        className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500 disabled:opacity-60"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlugZap className="h-4 w-4" />}
        {loading ? (fr ? "Vérification en cours…" : "Checking…") : fr ? "Vérifier la connexion" : "Check connection"}
      </button>
      <p className="text-[11px] text-slate-400">
        {fr
          ? "La vérification utilise les identifiants Metricool et le point d’accès configurés."
          : "This check uses the configured Metricool credentials and endpoint."}
      </p>
      {failed ? <p className="text-xs text-rose-600">{fr ? "Impossible de lancer la vérification. Réessayez." : "The connection check could not start. Try again."}</p> : null}
      {result ? (
        <div className="rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2">
          <div className="flex items-center gap-2">
            <Badge tone={metricoolToneForState(result.state)}>{adminFr(METRICOOL_STATE_LABELS[result.state], fr)}</Badge>
            {typeof result.httpStatus === "number" ? (
              <span className="text-[11px] text-slate-400">HTTP {result.httpStatus}</span>
            ) : null}
            {result.dbUpdated ? <span className="text-[11px] text-slate-400">· {fr ? "État mis à jour dans la base" : "DB status updated"}</span> : null}
          </div>
          <p className="mt-1 text-xs text-slate-600">{adminFr(result.message, fr)}</p>
        </div>
      ) : null}
    </div>
  );
}
