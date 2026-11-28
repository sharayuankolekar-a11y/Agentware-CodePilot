import React, { useState } from "react";
import { OctagonAlert, Loader2 } from "lucide-react";

export default function KillSwitch({ activeTaskId, onKill, compact = false }) {
  const [killing, setKilling] = useState(false);

  const handleClick = async () => {
    if (!activeTaskId || killing || !onKill) return;
    setKilling(true);
    try {
      await onKill(activeTaskId);
    } finally {
      setKilling(false);
    }
  };

  const isArmed = Boolean(activeTaskId);
  const btnClass = isArmed
    ? "bg-red-500/15 text-red-300 border border-red-500/50 hover:bg-red-600 hover:text-white hover:border-red-500 shadow-[0_0_16px_rgba(239,68,68,0.18)] cursor-pointer"
    : "bg-[#0B0D12] text-slate-500 border border-[#222634] cursor-not-allowed";

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={!isArmed || killing}
      aria-label={
        isArmed
          ? `Activate emergency kill switch for active task ${activeTaskId}`
          : "Emergency kill switch idle, no active task"
      }
      className={`inline-flex items-center justify-center gap-2 px-3 py-1.5 min-h-[36px] rounded-lg font-mono text-xs font-semibold tracking-wide transition ${btnClass}`}
    >
      {killing ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        <OctagonAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
      )}
      <span className={compact ? "hidden sm:inline" : ""}>
        {killing
          ? "ABORTING..."
          : isArmed
          ? `KILL SWITCH [${activeTaskId}]`
          : "KILL SWITCH [IDLE]"}
      </span>
      {compact && (
        <span className="sm:hidden">{isArmed ? `KILL [${activeTaskId}]` : "IDLE"}</span>
      )}
    </button>
  );
}
