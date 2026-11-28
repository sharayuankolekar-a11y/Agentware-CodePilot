import React from "react";
import { Check, ChevronRight, CircleDot, OctagonAlert, ShieldAlert } from "lucide-react";
import StatusBadge from "./StatusBadge";

const STAGES = ["System", "Investigator", "Analyzer", "Modifier", "Testing", "Verifier"];

export default function AgentStatus({ currentStage = "System", status = "Running", completedStages = [] }) {
  const normalizedCurrent = (currentStage || "System").toLowerCase();
  const normalizedStatus = (status || "Running").toLowerCase();
  const isCompleted = normalizedStatus === "completed" || normalizedStatus === "verified";
  const isHalted =
    normalizedStatus === "killed" ||
    normalizedStatus === "aborted (security)" ||
    normalizedStatus === "failed";

  const currentIdx = STAGES.findIndex((s) => s.toLowerCase() === normalizedCurrent);
  const completedSet = new Set(completedStages.map((s) => s.toLowerCase()));

  return (
    <section
      aria-label="Agent FSM Pipeline"
      className="cp-card bg-[#13161F] border border-[#222634] rounded-xl p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="text-xs font-mono uppercase tracking-wider text-slate-400">
            Agent FSM Pipeline
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {isCompleted
              ? "All pipeline stages verified."
              : isHalted
              ? `Pipeline halted at stage: ${currentStage}`
              : `Currently executing: ${currentStage}`}
          </p>
        </div>
        <StatusBadge status={status} />
      </div>

      <ol className="flex flex-wrap items-center gap-2 font-mono text-xs">
        {STAGES.map((stage, idx) => {
          const lower = stage.toLowerCase();
          const isCurrent = lower === normalizedCurrent;
          const isDone =
            isCompleted ||
            (currentIdx > idx && !isHalted) ||
            (completedSet.has(lower) && !isCurrent);

          let stageClass = "bg-[#0B0D12] border-[#222634] text-slate-400";
          let icon = <span className="w-1.5 h-1.5 rounded-full bg-slate-600" aria-hidden="true" />;

          if (isHalted && isCurrent) {
            stageClass = "bg-rose-500/15 border-rose-500/50 text-rose-300 font-semibold";
            icon =
              normalizedStatus === "aborted (security)" ? (
                <ShieldAlert className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
              ) : (
                <OctagonAlert className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
              );
          } else if (isDone) {
            stageClass = "bg-emerald-500/10 border-emerald-500/35 text-emerald-300";
            icon = <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />;
          } else if (isCurrent) {
            stageClass =
              "bg-purple-500/20 border-purple-500/70 text-purple-200 font-semibold shadow-[0_0_12px_rgba(139,92,246,0.2)]";
            icon = <CircleDot className="w-3.5 h-3.5 text-purple-300 animate-pulse" aria-hidden="true" />;
          }

          return (
            <React.Fragment key={stage}>
              <li
                aria-current={isCurrent ? "step" : undefined}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition ${stageClass}`}
              >
                {icon}
                <span>{stage}</span>
              </li>
              {idx < STAGES.length - 1 && (
                <li aria-hidden="true" className="text-slate-600">
                  <ChevronRight className="w-3.5 h-3.5" />
                </li>
              )}
            </React.Fragment>
          );
        })}

        {(normalizedCurrent === "security" || normalizedCurrent === "killswitch") && (
          <>
            <li aria-hidden="true" className="text-slate-600">
              <ChevronRight className="w-3.5 h-3.5" />
            </li>
            <li
              aria-current="step"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border bg-rose-500/15 border-rose-500/50 text-rose-300 font-semibold"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
              <span>{currentStage}</span>
            </li>
          </>
        )}
      </ol>
    </section>
  );
}
