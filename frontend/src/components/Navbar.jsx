import React from "react";
import { Link } from "react-router-dom";
import { Menu, ShieldCheck, Terminal, Radio } from "lucide-react";
import KillSwitch from "./KillSwitch";

export default function Navbar({
  connected,
  activeCount,
  activeTaskId,
  onKill,
  onOpenMenu,
  menuExpanded,
}) {
  return (
    <header className="h-14 bg-[#13161F]/95 backdrop-blur-md border-b border-[#222634] px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
          aria-expanded={menuExpanded}
          aria-controls="mobile-nav-drawer"
          className="md:hidden inline-flex items-center justify-center w-10 h-10 -ml-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-[#1A1E2B] transition"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <Link
          to="/"
          className="flex items-center gap-2.5 text-slate-100 font-bold text-base sm:text-lg tracking-tight hover:opacity-90 transition shrink-0"
        >
          <span className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-500/35 flex items-center justify-center text-blue-400">
            <Terminal className="w-4 h-4" aria-hidden="true" />
          </span>
          <span>CodePilot</span>
        </Link>

        <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 whitespace-nowrap">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Sandbox: DOCKER ISOLATED</span>
        </span>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-mono ${
            connected
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : "bg-amber-500/10 border-amber-500/30 text-amber-300"
          }`}
          role="status"
          aria-label={`WebSocket status: ${connected ? "Live" : "Reconnecting"}`}
        >
          <Radio
            className={`w-3.5 h-3.5 shrink-0 ${connected ? "text-emerald-400" : "text-amber-400 animate-pulse"}`}
            aria-hidden="true"
          />
          <span className="hidden sm:inline">WS:</span>
          <span className="font-semibold">{connected ? "LIVE" : "RECONNECTING"}</span>
        </div>

        <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg bg-[#0B0D12] border border-[#222634] text-slate-300 tabular-nums">
          <span className="text-slate-400">Active:</span>
          <strong className={activeCount > 0 ? "text-blue-400" : "text-slate-200"}>
            {activeCount}
          </strong>
        </div>

        <KillSwitch activeTaskId={activeTaskId} onKill={onKill} compact />
      </div>
    </header>
  );
}
