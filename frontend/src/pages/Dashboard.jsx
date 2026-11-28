import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Activity,
  CheckCircle2,
  Cpu,
  ShieldAlert,
  RefreshCw,
  GitPullRequest,
  ExternalLink,
  Search,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import TaskCard from "../components/TaskCard";
import StatusBadge from "../components/StatusBadge";
import { formatShortTime, isTaskActive, isValidGitHubPrUrl } from "../utils/taskHelpers";

export default function Dashboard({
  tasks = [],
  alerts = [],
  pullRequests = [],
  loading = false,
  lastUpdated = null,
  onRefresh,
}) {
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const verifiedCount = tasks.filter((t) => {
    const s = (t.status || "").toLowerCase();
    return s === "completed" || s === "verified";
  }).length;
  const activeTasks = tasks.filter((t) => isTaskActive(t.status));
  const verifiedRate =
    tasks.length > 0 ? Math.round((verifiedCount / tasks.length) * 100) : null;

  const prByTaskId = useMemo(() => {
    const map = {};
    for (const pr of pullRequests) {
      if (pr.task_id && !map[pr.task_id]) {
        map[pr.task_id] = pr;
      }
    }
    return map;
  }, [pullRequests]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const s = (t.status || "").toLowerCase();
      if (filter === "ACTIVE" && !isTaskActive(t.status)) return false;
      if (filter === "VERIFIED" && s !== "completed" && s !== "verified") return false;
      if (
        filter === "BLOCKED" &&
        s !== "killed" &&
        s !== "aborted (security)" &&
        s !== "failed"
      ) {
        return false;
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          (t.task_id || "").toLowerCase().includes(q) ||
          (t.issue_title || "").toLowerCase().includes(q) ||
          (t.repository_url || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tasks, filter, query]);

  const handleRefresh = async () => {
    if (!onRefresh || refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-blue-400 mb-1">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Autonomous Engineering Control Plane</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Overview Dashboard
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Monitor autonomous issue analysis, sandboxed test runs, and security guardrails.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {lastUpdated && (
            <span className="text-xs font-mono text-slate-500 hidden lg:inline tabular-nums">
              Synced {formatShortTime(lastUpdated)}
            </span>
          )}
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#13161F] border border-[#222634] hover:border-slate-600 text-slate-200 text-sm font-medium transition disabled:opacity-60"
          >
            <RefreshCw
              className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
          <Link
            to="/tasks"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold shadow-sm shadow-blue-950/50 transition"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>New Task</span>
          </Link>
        </div>
      </div>

      {/* KPI Metrics */}
      <section aria-label="Key metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="cp-card bg-[#13161F] border border-[#222634] rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>TOTAL RUNS</span>
            <Activity className="w-4 h-4 text-slate-500" aria-hidden="true" />
          </div>
          <div className="text-3xl font-mono font-bold text-white mt-2 tabular-nums">
            {loading ? "—" : tasks.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">All submitted repair tasks</div>
        </div>

        <div className="cp-card bg-[#13161F] border border-[#222634] rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>VERIFIED PATCHES</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-mono font-bold text-emerald-400 tabular-nums">
              {loading ? "—" : verifiedCount}
            </span>
            {!loading && verifiedRate !== null && (
              <span className="text-xs font-mono text-emerald-300/80 tabular-nums">
                ({verifiedRate}%)
              </span>
            )}
          </div>
          <div className="text-xs text-slate-500 mt-1">Passed sandbox verification</div>
        </div>

        <div className="cp-card bg-[#13161F] border border-[#222634] rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>ACTIVE RUNS</span>
            <Cpu
              className={`w-4 h-4 ${activeTasks.length > 0 ? "text-blue-400 animate-pulse" : "text-slate-500"}`}
              aria-hidden="true"
            />
          </div>
          <div className="text-3xl font-mono font-bold text-blue-400 mt-2 tabular-nums">
            {loading ? "—" : activeTasks.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {activeTasks.length > 0 ? "Currently executing in sandbox" : "Agent pipeline idle"}
          </div>
        </div>

        <Link
          to="/security"
          className="cp-card bg-[#13161F] border border-[#222634] hover:border-rose-500/40 rounded-xl p-4 sm:p-5 transition block"
        >
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>SECURITY BLOCKS</span>
            <ShieldAlert className="w-4 h-4 text-rose-400" aria-hidden="true" />
          </div>
          <div className="text-3xl font-mono font-bold text-rose-400 mt-2 tabular-nums">
            {loading ? "—" : alerts.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {alerts.length > 0 ? "Inspect blocked violations →" : "Zero policy violations"}
          </div>
        </Link>
      </section>

      {/* Active Run Spotlight */}
      {activeTasks.length > 0 && (
        <section
          aria-label="Active run spotlight"
          className="cp-card bg-gradient-to-r from-blue-950/35 via-[#13161F] to-purple-950/25 border border-blue-500/35 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-blue-300 font-semibold">
                Active Run Spotlight
              </span>
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/30">
                {activeTasks[0].task_id}
              </span>
              <StatusBadge status={activeTasks[0].status} size="xs" />
            </div>
            <h2 className="text-base sm:text-lg font-semibold text-white truncate">
              {activeTasks[0].issue_title}
            </h2>
            <p className="text-xs font-mono text-slate-400 truncate">
              {activeTasks[0].repository_url}
            </p>
          </div>
          <Link
            to={`/tasks/${activeTasks[0].task_id}`}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono font-semibold transition shrink-0"
          >
            <span>Inspect Live Stream</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </section>
      )}

      {/* Recent Executions */}
      <section aria-label="Recent executions" className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h2 className="text-sm font-mono uppercase tracking-wider text-slate-300">
            Recent Executions ({filteredTasks.length})
          </h2>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <search className="relative">
              <Search
                className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search ID, title, repo..."
                aria-label="Search recent executions"
                className="w-full sm:w-56 bg-[#13161F] border border-[#222634] rounded-lg pl-8 pr-3 py-1.5 min-h-[36px] text-xs font-mono text-slate-200 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </search>

            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter tasks by status">
              {[
                { key: "ALL", label: "All" },
                { key: "ACTIVE", label: "Active" },
                { key: "VERIFIED", label: "Verified" },
                { key: "BLOCKED", label: "Blocked / Halted" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  aria-pressed={filter === tab.key}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-mono border transition ${
                    filter === tab.key
                      ? "bg-blue-500/15 text-blue-300 border-blue-500/40"
                      : "bg-[#13161F] text-slate-400 border-[#222634] hover:text-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {loading ? (
            <div className="space-y-3" aria-busy="true" aria-label="Loading tasks">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="bg-[#13161F] border border-[#222634] rounded-xl p-5 animate-pulse space-y-3"
                >
                  <div className="h-4 w-36 bg-slate-800 rounded" />
                  <div className="h-5 w-2/3 bg-slate-800 rounded" />
                  <div className="h-3 w-1/3 bg-slate-800 rounded" />
                </div>
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <div className="cp-card bg-[#13161F] border border-[#222634] rounded-xl p-8 sm:p-10 text-center space-y-3">
              <p className="text-slate-300 text-sm font-medium">
                No repair tasks have been submitted yet.
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Launch one of the built-in zero-credential demo presets or connect a GitHub repository issue to start the autonomous pipeline.
              </p>
              <div className="pt-1">
                <Link
                  to="/tasks"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Launch First Autonomous Run
                </Link>
              </div>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="cp-card bg-[#13161F] border border-[#222634] rounded-xl p-8 text-center text-sm text-slate-400">
              No executions match your current filter.
            </div>
          ) : (
            filteredTasks.map((task) => (
              <TaskCard
                key={task.task_id}
                task={task}
                pullRequest={prByTaskId[task.task_id] || null}
              />
            ))
          )}
        </div>
      </section>

      {/* Pull Requests & Recent Security Events */}
      <section aria-label="Pull requests and security summary" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="cp-card bg-[#13161F] border border-[#222634] rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-mono uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <GitPullRequest className="w-4 h-4 text-purple-400" aria-hidden="true" />
              <span>Generated Pull Requests</span>
            </h2>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {pullRequests.length} total
            </span>
          </div>

          {pullRequests.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              No pull requests generated yet. Verified runs prepare PRs for human approval.
            </p>
          ) : (
            <ul className="space-y-2">
              {pullRequests.slice(0, 4).map((pr) => (
                <li
                  key={pr.id}
                  className="bg-[#0B0D12] border border-[#222634] rounded-lg p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-mono">
                      <span className="text-purple-300 font-semibold">PR #{pr.pr_number}</span>
                      <span className="text-slate-500">•</span>
                      <Link
                        to={`/tasks/${pr.task_id}`}
                        className="text-blue-400 hover:underline"
                      >
                        {pr.task_id}
                      </Link>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 text-[10px]">
                        {pr.status}
                      </span>
                    </div>
                    <div className="text-xs font-mono text-slate-400 truncate mt-1">
                      Branch: {pr.branch_name}
                    </div>
                  </div>
                  {isValidGitHubPrUrl(pr.pr_url) ? (
                    <a
                      href={pr.pr_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#13161F] border border-[#222634] text-xs font-mono text-slate-300 hover:text-blue-300 hover:border-blue-500/40 transition shrink-0"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  ) : (
                    <Link
                      to={`/tasks/${pr.task_id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#13161F] border border-[#222634] text-xs font-mono text-slate-300 hover:text-blue-300 hover:border-blue-500/40 transition shrink-0"
                    >
                      <span>Inspect</span>
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="cp-card bg-[#13161F] border border-[#222634] rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-mono uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" aria-hidden="true" />
              <span>Security Guardrail Log</span>
            </h2>
            <Link to="/security" className="text-xs font-mono text-blue-400 hover:underline">
              View all →
            </Link>
          </div>

          {alerts.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              All submissions passed input validation, prompt injection scanning, and path policy checks.
            </p>
          ) : (
            <ul className="space-y-2">
              {alerts.slice(0, 4).map((al) => (
                <li
                  key={al.id}
                  className="bg-[#0B0D12] border border-rose-500/25 rounded-lg p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-mono">
                    <span className="text-rose-300 font-semibold">{al.alert_type}</span>
                    <Link
                      to={`/tasks/${al.task_id}`}
                      className="text-slate-400 hover:text-blue-300"
                    >
                      {al.task_id}
                    </Link>
                  </div>
                  <p className="text-xs text-slate-300 line-clamp-2">{al.description}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
