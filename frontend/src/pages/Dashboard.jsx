import React from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import TaskCard from "../components/TaskCard";

export default function Dashboard({ tasks, alerts }) {
  const verified = tasks.filter((t) => t.status === "completed" || t.status === "VERIFIED").length;
  const active = tasks.filter((t) => t.status === "Running" || t.status === "testing").length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Overview Dashboard</h1>
          <p className="text-sm text-slate-400">Autonomous AI Software Engineering Control Plane</p>
        </div>
        <Link to="/tasks" className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition">
          <Plus className="w-4 h-4" /> New Task
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#13161F] border border-[#222634] rounded-xl p-4">
          <div className="text-xs font-mono text-slate-400">TOTAL RUNS</div>
          <div className="text-2xl font-mono font-bold mt-1">{tasks.length}</div>
        </div>
        <div className="bg-[#13161F] border border-[#222634] rounded-xl p-4">
          <div className="text-xs font-mono text-slate-400">VERIFIED PATCHES</div>
          <div className="text-2xl font-mono font-bold text-emerald-400 mt-1">{verified}</div>
        </div>
        <div className="bg-[#13161F] border border-[#222634] rounded-xl p-4">
          <div className="text-xs font-mono text-slate-400">ACTIVE RUNS</div>
          <div className="text-2xl font-mono font-bold text-blue-400 mt-1">{active}</div>
        </div>
        <div className="bg-[#13161F] border border-[#222634] rounded-xl p-4">
          <div className="text-xs font-mono text-slate-400">SECURITY BLOCKS</div>
          <div className="text-2xl font-mono font-bold text-red-400 mt-1">{alerts.length}</div>
        </div>
      </div>

      <div>
        <h2 className="text-sm font-mono uppercase text-slate-400 mb-3">Recent Executions</h2>
        <div className="space-y-3">
          {tasks.length === 0 ? (
            <div className="bg-[#13161F] border border-[#222634] rounded-xl p-8 text-center text-slate-400 text-sm">
              No tasks submitted yet. Click <strong>+ New Task</strong> to launch your first autonomous run!
            </div>
          ) : (
            tasks.map((task) => <TaskCard key={task.task_id} task={task} />)
          )}
        </div>
      </div>
    </div>
  );
}
