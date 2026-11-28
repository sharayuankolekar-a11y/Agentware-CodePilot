import React, { useState } from "react";
import {
  Server,
  Radio,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Lock,
} from "lucide-react";
import { API_BASE, fetchTasks } from "../services/api";
import { WS_URL } from "../hooks/useAgentStatus";

export default function Settings({ connected = false, onRefresh }) {
  const [checking, setChecking] = useState(false);
  const [healthResult, setHealthResult] = useState(null);

  const checkBackend = async () => {
    setChecking(true);
    setHealthResult(null);
    const start = performance.now();
    try {
      const list = await fetchTasks();
      const ms = Math.round(performance.now() - start);
      setHealthResult({
        ok: true,
        message: `Backend reachable (${ms}ms) • ${Array.isArray(list) ? list.length : 0} task(s) loaded`,
      });
      if (onRefresh) await onRefresh();
    } catch (err) {
      setHealthResult({
        ok: false,
        message: err?.message || "Failed to connect to backend API",
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          System Configuration
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Read-only runtime endpoints, WebSocket stream diagnostics, and enforced safety policies.
        </p>
      </div>

      <section className="cp-card bg-[#13161F] border border-[#222634] rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#222634]">
          <h2 className="text-sm font-mono uppercase tracking-wider text-slate-300">
            Integration &amp; Stream Endpoints
          </h2>
          <button
            type="button"
            onClick={checkBackend}
            disabled={checking}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 min-h-[38px] rounded-lg bg-[#0B0D12] border border-[#222634] hover:border-blue-500/50 text-xs font-mono text-slate-200 hover:text-blue-300 disabled:opacity-60 transition w-fit"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${checking ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>{checking ? "Testing..." : "Test API Connection"}</span>
          </button>
        </div>

        {healthResult && (
          <div
            role="status"
            className={`rounded-lg border px-3.5 py-2.5 text-xs font-mono flex items-center gap-2 ${
              healthResult.ok
                ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-300"
                : "bg-rose-500/10 border-rose-500/35 text-rose-300"
            }`}
          >
            {healthResult.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{healthResult.message}</span>
          </div>
        )}

        <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
          <div className="rounded-lg bg-[#0B0D12] border border-[#222634] p-4 space-y-1.5">
            <dt className="text-slate-400 flex items-center gap-2">
              <Server className="w-4 h-4 text-blue-400" aria-hidden="true" />
              <span>Backend API Endpoint</span>
            </dt>
            <dd className="text-blue-300 break-all font-medium">{API_BASE}</dd>
          </div>

          <div className="rounded-lg bg-[#0B0D12] border border-[#222634] p-4 space-y-1.5">
            <dt className="text-slate-400 flex items-center gap-2">
              <Radio className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              <span>WebSocket Event Stream</span>
            </dt>
            <dd className="flex flex-wrap items-center gap-2">
              <span className="text-emerald-300 break-all font-medium">{WS_URL}</span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] border ${
                  connected
                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                    : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                }`}
              >
                {connected ? "LIVE" : "RECONNECTING"}
              </span>
            </dd>
          </div>
        </dl>
      </section>

      <section className="cp-card bg-[#13161F] border border-[#222634] rounded-xl p-5 sm:p-6 space-y-4">
        <h2 className="text-sm font-mono uppercase tracking-wider text-slate-300 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
          <span>Enforced Safety Policies</span>
        </h2>

        <div className="divide-y divide-[#222634] font-mono text-xs">
          <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-slate-300">Auto-Merge Pull Requests</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30 w-fit">
              <Lock className="w-3 h-3" aria-hidden="true" />
              DISABLED (Human Approval Required)
            </span>
          </div>
          <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-slate-300">Sandbox Isolation Mode</span>
            <span className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 w-fit">
              DOCKER ISOLATED
            </span>
          </div>
          <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-slate-300">Input Validation &amp; Injection Scan</span>
            <span className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 w-fit">
              ENFORCED ON INGEST
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
