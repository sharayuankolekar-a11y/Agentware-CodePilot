import React, { useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  ListTodo,
  ShieldAlert,
  Settings,
  X,
  Lock,
  Terminal,
} from "lucide-react";

const NAV_LINKS = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/tasks", label: "Tasks & New Run", icon: ListTodo },
  { to: "/security", label: "Security & Alerts", icon: ShieldAlert },
  { to: "/settings", label: "Settings", icon: Settings },
];

function NavList({ taskCount = 0, alertCount = 0, onNavigate }) {
  return (
    <ul className="space-y-1">
      {NAV_LINKS.map(({ to, label, icon: Icon, end }) => {
        const badge =
          to === "/tasks" && taskCount > 0
            ? taskCount
            : to === "/security" && alertCount > 0
            ? alertCount
            : null;
        const badgeStyle =
          to === "/security"
            ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
            : "bg-blue-500/15 text-blue-300 border-blue-500/30";

        return (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `group flex items-center justify-between gap-2.5 px-3 py-2.5 min-h-[42px] rounded-lg text-sm font-medium transition border ${
                  isActive
                    ? "bg-blue-500/15 text-blue-300 border-blue-500/35 shadow-[inset_3px_0_0_0_#3B82F6]"
                    : "text-slate-400 border-transparent hover:text-slate-100 hover:bg-[#1A1E2B]"
                }`
              }
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </span>
              {badge !== null && (
                <span
                  className={`text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded border ${badgeStyle}`}
                >
                  {badge}
                </span>
              )}
            </NavLink>
          </li>
        );
      })}
    </ul>
  );
}

function SidebarFooter({ connected }) {
  return (
    <div className="mt-auto pt-4 border-t border-[#222634] space-y-2.5">
      <div className="rounded-lg bg-[#0B0D12] border border-[#222634] p-3 text-xs space-y-1.5">
        <div className="flex items-center justify-between text-slate-300 font-medium">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            Human PR Gate
          </span>
          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            ON
          </span>
        </div>
        <p className="text-[11px] text-slate-500 leading-relaxed">
          Auto-merge disabled. Stream{" "}
          <span className={connected ? "text-emerald-400" : "text-amber-400"}>
            {connected ? "connected" : "reconnecting"}
          </span>
          .
        </p>
      </div>
    </div>
  );
}

export default function Sidebar({
  taskCount = 0,
  alertCount = 0,
  connected = false,
  mobileOpen = false,
  onCloseMobile,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (mobileOpen && !dialog.open) {
      dialog.showModal();
    } else if (!mobileOpen && dialog.open) {
      dialog.close();
    }
  }, [mobileOpen]);

  const handleDialogCancel = (e) => {
    e.preventDefault();
    if (onCloseMobile) onCloseMobile();
  };

  const handleDialogClick = (e) => {
    if (e.target === dialogRef.current && onCloseMobile) {
      onCloseMobile();
    }
  };

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        aria-label="Sidebar navigation"
        className="w-60 shrink-0 bg-[#13161F]/90 border-r border-[#222634] min-h-[calc(100dvh-3.5rem)] p-4 hidden md:flex md:flex-col sticky top-14 self-start max-h-[calc(100dvh-3.5rem)] overflow-y-auto"
      >
        <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-3 px-2">
          Control Plane
        </div>
        <nav aria-label="Primary">
          <NavList taskCount={taskCount} alertCount={alertCount} />
        </nav>
        <SidebarFooter connected={connected} />
      </aside>

      {/* Mobile & tablet native modal dialog drawer */}
      <dialog
        ref={dialogRef}
        id="mobile-nav-drawer"
        aria-label="Navigation menu"
        onCancel={handleDialogCancel}
        onClick={handleDialogClick}
        className="cp-drawer md:hidden"
      >
        <div className="w-[min(18rem,82dvw)] h-full bg-[#13161F] border-r border-[#222634] p-4 flex flex-col shadow-2xl">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#222634]">
            <div className="flex items-center gap-2 font-bold text-slate-100">
              <span className="w-7 h-7 rounded-lg bg-blue-500/15 border border-blue-500/35 flex items-center justify-center text-blue-400">
                <Terminal className="w-4 h-4" aria-hidden="true" />
              </span>
              <span>CodePilot</span>
            </div>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-400 hover:text-white hover:bg-[#1A1E2B] transition"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Mobile primary">
            <NavList
              taskCount={taskCount}
              alertCount={alertCount}
              onNavigate={onCloseMobile}
            />
          </nav>

          <SidebarFooter connected={connected} />
        </div>
      </dialog>
    </>
  );
}
