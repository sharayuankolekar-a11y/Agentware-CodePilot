import React from "react";
import { Link } from "react-router-dom";
import { ShieldAlert, ArrowUpRight, Clock } from "lucide-react";
import { formatTimestamp } from "../utils/taskHelpers";

export default function SecurityAlert({ alert }) {
  const severity = (alert.severity || "Medium").toLowerCase();
  const severityClass =
    severity === "high" || severity === "critical"
      ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
      : severity === "low"
      ? "bg-amber-500/15 text-amber-300 border-amber-500/35"
      : "bg-orange-500/20 text-orange-300 border-orange-500/40";

  return (
    <article className="cp-card bg-[#13161F] border border-rose-500/30 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:border-rose-500/55 transition">
      <div className="flex items-start gap-3.5 min-w-0">
        <div className="w-9 h-9 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0 mt-0.5">
          <ShieldAlert className="w-5 h-5 text-rose-400" aria-hidden="true" />
        </div>
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="text-rose-300 font-bold">{alert.alert_type}</span>
            <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold uppercase ${severityClass}`}>
              {alert.severity}
            </span>
            <span className="text-slate-400">
              Task: <strong className="text-slate-200">{alert.task_id}</strong>
            </span>
            {alert.timestamp && (
              <span className="inline-flex items-center gap-1 text-slate-400 text-[11px] tabular-nums">
                <Clock className="w-3 h-3 text-slate-500" aria-hidden="true" />
                {formatTimestamp(alert.timestamp)}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-200 leading-relaxed break-words">
            {alert.description}
          </p>
        </div>
      </div>

      {alert.task_id && (
        <Link
          to={`/tasks/${alert.task_id}`}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[36px] rounded-lg bg-[#0B0D12] border border-[#222634] text-xs font-mono text-slate-300 hover:text-rose-300 hover:border-rose-500/40 transition shrink-0"
        >
          <span>View Task</span>
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      )}
    </article>
  );
}
