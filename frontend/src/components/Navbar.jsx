import React from "react";
import { ShieldCheck, Terminal } from "lucide-react";
import KillSwitch from "./KillSwitch";

export default function Navbar({ connected, activeCount, activeTaskId, onKill }) {
  return (
    <header className="h-14 bg-[#13161F] border-b border-[#222634] px-6 flex items-center justify-between sticky top-0 z-10">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-blue-400 font-bold text-lg tracking-tight">
          <Terminal className="w-5 h-5" />
          <span>CodePilot</span>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
          <ShieldCheck className="w-3.5 h-3.5" />
          Sandbox: DOCKER ISOLATED
        </span>
      </div>

      <div className="flex items-center gap-4">
        <span className="text-xs font-mono text-slate-400">
          WS:{" "}
          <span className={connected ? "text-emerald-400" : "text-amber-400"}>
            {connected ? "LIVE" : "RECONNECTING"}
          </span>
        </span>
        <span className="text-xs font-mono px-2.5 py-1 rounded bg-[#0B0D12] border border-[#222634]">
          Active: <strong className="text-blue-400">{activeCount}</strong>
        </span>
        <KillSwitch activeTaskId={activeTaskId} onKill={onKill} />
      </div>
    </header>
  );
}
