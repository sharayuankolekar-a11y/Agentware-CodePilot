import React, { useMemo, useState } from "react";
import { ShieldCheck, ShieldAlert, Lock, FileLock2, Search } from "lucide-react";
import SecurityAlert from "../components/SecurityAlert";

const GUARDRAILS = [
  {
    title: "Prompt Injection Defense",
    desc: "Scans issue titles & descriptions before task dispatch.",
    icon: ShieldCheck,
  },
  {
    title: "Path & Symlink Fence",
    desc: "Blocks unauthorized file edits outside permitted repo paths.",
    icon: FileLock2,
  },
  {
    title: "Secret Scanner & Redaction",
    desc: "Prevents API keys or credentials from leaking in patches.",
    icon: Lock,
  },
  {
    title: "Human PR Approval Gate",
    desc: "Auto-merge is strictly disabled across all runs.",
    icon: ShieldAlert,
  },
];

export default function Security({ alerts = [], loading = false }) {
  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [query, setQuery] = useState("");

  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      if (
        severityFilter !== "ALL" &&
        (a.severity || "").toUpperCase() !== severityFilter
      ) {
        return false;
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          (a.alert_type || "").toLowerCase().includes(q) ||
          (a.description || "").toLowerCase().includes(q) ||
          (a.task_id || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [alerts, severityFilter, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Security &amp; Guardrails
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Prompt Injection Defense, Secret Scanner, Path Fence &amp; Sandbox Policy
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border font-mono text-xs w-fit ${
            alerts.length > 0
              ? "bg-rose-500/10 border-rose-500/35 text-rose-300"
              : "bg-emerald-500/10 border-emerald-500/35 text-emerald-300"
          }`}
        >
          {alerts.length > 0 ? (
            <>
              <ShieldAlert className="w-4 h-4" aria-hidden="true" />
              <span>{alerts.length} Violation(s) Logged</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>All Guardrails Nominal</span>
            </>
          )}
        </span>
      </div>

      {/* Active Policy Posture */}
      <section aria-label="Active security guardrails" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {GUARDRAILS.map(({ title, desc, icon: Icon }) => (
          <div
            key={title}
            className="cp-card bg-[#13161F] border border-[#222634] rounded-xl p-4 space-y-1.5"
          >
            <div className="flex items-center justify-between">
              <Icon className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                ACTIVE
              </span>
            </div>
            <h2 className="text-sm font-semibold text-white">{title}</h2>
            <p className="text-xs text-slate-400 leading-relaxed">{desc}</p>
          </div>
        ))}
      </section>

      {/* Filter Bar */}
      {alerts.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter alerts by severity">
            {["ALL", "HIGH", "MEDIUM", "LOW"].map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                aria-pressed={severityFilter === sev}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono border transition ${
                  severityFilter === sev
                    ? "bg-rose-500/15 text-rose-300 border-rose-500/40"
                    : "bg-[#13161F] text-slate-400 border-[#222634] hover:text-slate-200"
                }`}
              >
                {sev === "ALL" ? "All Severities" : sev}
              </button>
            ))}
          </div>

          <search className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search alerts..."
              aria-label="Search security alerts"
              className="w-full sm:w-60 bg-[#13161F] border border-[#222634] rounded-lg pl-8 pr-3 py-1.5 min-h-[36px] text-xs font-mono text-slate-200 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </search>
        </div>
      )}

      {/* Alerts List */}
      <section aria-label="Security alerts" className="space-y-3">
        {loading ? (
          <div className="bg-[#13161F] border border-[#222634] rounded-xl p-6 text-sm text-slate-400">
            Checking security alert stream...
          </div>
        ) : alerts.length === 0 ? (
          <div className="cp-card bg-emerald-500/5 border border-emerald-500/25 rounded-xl p-8 text-center space-y-2">
            <ShieldCheck className="w-8 h-8 text-emerald-400 mx-auto" aria-hidden="true" />
            <p className="text-sm font-medium text-emerald-200">
              Zero security violations detected.
            </p>
            <p className="text-xs text-slate-400">
              Human approval gate for Pull Requests is enforced. Try Preset #3 on the Tasks page to verify prompt injection blocking.
            </p>
          </div>
        ) : filteredAlerts.length === 0 ? (
          <div className="bg-[#13161F] border border-[#222634] rounded-xl p-6 text-center text-sm text-slate-400">
            No security alerts match your current filter.
          </div>
        ) : (
          filteredAlerts.map((a) => <SecurityAlert key={a.id} alert={a} />)
        )}
      </section>
    </div>
  );
}
