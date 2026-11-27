import React from "react";

const STAGES = ["System", "Investigator", "Analyzer", "Modifier", "Testing", "Verifier"];

export default function AgentStatus({ currentStage = "System", status = "Running" }) {
  const statusBadge =
    status === "Killed"
      ? "bg-red-500/20 text-red-400"
      : status === "completed"
      ? "bg-emerald-500/20 text-emerald-400"
      : "bg-blue-500/20 text-blue-400";

  return (
    <div className="bg-[#13161F] border border-[#222634] rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-mono uppercase text-slate-400">Agent FSM Pipeline</span>
        <span className={"text-xs font-mono px-2 py-0.5 rounded " + statusBadge}>
          {status}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
        {STAGES.map((stage, idx) => {
          const active = stage.toLowerCase() === currentStage.toLowerCase();
          const stageClass = active
            ? "bg-purple-500/20 border-purple-500 text-purple-300 font-bold"
            : "bg-[#0B0D12] border-[#222634] text-slate-400";
          return (
            <React.Fragment key={stage}>
              <span className={"px-2.5 py-1 rounded border " + stageClass}>
                {stage}
              </span>
              {idx < STAGES.length - 1 && <span className="text-slate-600">&gt;</span>}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
