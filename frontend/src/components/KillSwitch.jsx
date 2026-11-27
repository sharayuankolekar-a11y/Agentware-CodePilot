import React from "react";
import { OctagonAlert } from "lucide-react";

export default function KillSwitch({ activeTaskId, onKill }) {
  const btnClass = activeTaskId
    ? "bg-red-500/20 text-red-400 border border-red-500/50 hover:bg-red-500 hover:text-white cursor-pointer"
    : "bg-slate-800/60 text-slate-500 border border-slate-700 cursor-not-allowed";

  return (
    <button
      onClick={() => activeTaskId && onKill(activeTaskId)}
      disabled={!activeTaskId}
      className={"flex items-center gap-2 px-3 py-1.5 rounded font-mono text-xs font-bold tracking-wider transition " + btnClass}
    >
      <OctagonAlert className="w-4 h-4" />
      {activeTaskId ? "KILL SWITCH [" + activeTaskId + "]" : "KILL SWITCH [IDLE]"}
    </button>
  );
}
