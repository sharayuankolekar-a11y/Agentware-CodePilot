import React from "react";
import { NavLink } from "react-router-dom";
import { LayoutDashboard, ListTodo, ShieldAlert, Settings } from "lucide-react";

const links = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/tasks", label: "Tasks & New Run", icon: ListTodo },
  { to: "/security", label: "Security & Alerts", icon: ShieldAlert },
  { to: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar() {
  return (
    <aside className="w-56 bg-[#13161F] border-r border-[#222634] min-h-[calc(100vh-3.5rem)] p-4 hidden md:block">
      <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-3 px-2">
        Navigation
      </div>
      <nav className="space-y-1">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                isActive
                  ? "bg-blue-500/15 text-blue-400 border border-blue-500/30"
                  : "text-slate-400 hover:text-slate-100 hover:bg-[#1A1E2B]"
              }`
            }
          >
            <Icon className="w-4 h-4" />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
