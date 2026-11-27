import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

export default function TaskCard({ task }) {
  const badgeColor =
    task.status === "completed" || task.status === "VERIFIED"
      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
      : task.status === "Killed" || task.status === "Aborted (Security)"
      ? "bg-red-500/15 text-red-400 border-red-500/30"
      : "bg-amber-500/15 text-amber-400 border-amber-500/30";

  return (
    <div className="bg-[#13161F] border border-[#222634] rounded-xl p-4 flex items-center justify-between hover:border-blue-500/40 transition">
      <div>
        <div className="flex items-center gap-2.5 mb-1">
          <span className="font-mono text-xs text-blue-400 font-bold">{task.task_id}</span>
          <span className={"font-mono text-[11px] px-2 py-0.5 rounded border " + badgeColor}>
            {task.status}
          </span>
        </div>
        <h3 className="font-semibold text-slate-100">{task.issue_title}</h3>
        <p className="text-xs text-slate-400 mt-0.5 truncate max-w-md">{task.repository_url}</p>
      </div>
      <Link
        to={"/tasks/" + task.task_id}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B0D12] border border-[#222634] text-xs font-mono text-slate-300 hover:text-blue-400 hover:border-blue-500/40"
      >
        Inspect <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}
