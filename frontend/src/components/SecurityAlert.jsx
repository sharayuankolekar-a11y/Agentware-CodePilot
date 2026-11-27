import React from "react";
import { ShieldAlert } from "lucide-react";

export default function SecurityAlert({ alert }) {
  return (
    <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-start gap-3">
      <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
      <div>
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="text-red-400 font-bold">{alert.alert_type}</span>
          <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-300">{alert.severity}</span>
          <span className="text-slate-400">Task: {alert.task_id}</span>
        </div>
        <p className="text-sm text-slate-200 mt-1">{alert.description}</p>
      </div>
    </div>
  );
}
