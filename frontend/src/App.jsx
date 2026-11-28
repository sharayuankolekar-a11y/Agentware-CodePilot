import React, { useState, useEffect, useCallback } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AlertTriangle, RefreshCw } from "lucide-react";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import TaskDetails from "./pages/TaskDetails";
import Security from "./pages/Security";
import Settings from "./pages/Settings";
import {
  fetchTasks,
  fetchSecurityAlerts,
  fetchPullRequests,
  killTask,
} from "./services/api";
import { useAgentStatus } from "./hooks/useAgentStatus";
import { isTaskActive } from "./utils/taskHelpers";

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [pullRequests, setPullRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [tasksRes, alertsRes, prsRes] = await Promise.allSettled([
        fetchTasks(),
        fetchSecurityAlerts(),
        fetchPullRequests(),
      ]);

      let anyFailed = false;
      if (tasksRes.status === "fulfilled" && Array.isArray(tasksRes.value)) {
        setTasks(tasksRes.value);
      } else if (tasksRes.status === "rejected") {
        anyFailed = true;
      }

      if (alertsRes.status === "fulfilled" && Array.isArray(alertsRes.value)) {
        setAlerts(alertsRes.value);
      } else if (alertsRes.status === "rejected") {
        anyFailed = true;
      }

      if (prsRes.status === "fulfilled" && Array.isArray(prsRes.value)) {
        setPullRequests(prsRes.value);
      }

      if (anyFailed && tasksRes.status === "rejected") {
        setError(
          tasksRes.reason?.message ||
            "Unable to reach CodePilot backend at http://localhost:5000/api"
        );
      } else {
        setError(null);
      }
      setLastUpdated(Date.now());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const { connected } = useAgentStatus(loadData);

  const activeTasks = tasks.filter((t) => isTaskActive(t.status));
  const activeTaskId = activeTasks.length > 0 ? activeTasks[0].task_id : null;

  const handleKill = async (taskId) => {
    try {
      await killTask(taskId);
      await loadData();
    } catch (err) {
      setError(err?.message || "Failed to activate kill switch");
    }
  };

  return (
    <BrowserRouter>
      <div className="min-h-dvh bg-[#0B0D12] text-slate-100 cp-grid-bg flex flex-col">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <Navbar
          connected={connected}
          activeCount={activeTasks.length}
          activeTaskId={activeTaskId}
          onKill={handleKill}
          onOpenMenu={() => setMobileMenuOpen(true)}
          menuExpanded={mobileMenuOpen}
        />

        <div className="flex flex-1 min-w-0">
          <Sidebar
            taskCount={tasks.length}
            alertCount={alerts.length}
            connected={connected}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />

          <main
            id="main-content"
            tabIndex={-1}
            className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto outline-none"
          >
            {error && (
              <div
                role="alert"
                className="mb-6 rounded-xl bg-rose-500/10 border border-rose-500/35 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
              >
                <div className="flex items-start sm:items-center gap-2.5 text-rose-200">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  onClick={loadData}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B0D12] border border-rose-500/40 text-xs font-mono text-rose-200 hover:bg-rose-500/20 transition shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Retry
                </button>
              </div>
            )}

            <Routes>
              <Route
                path="/"
                element={
                  <Dashboard
                    tasks={tasks}
                    alerts={alerts}
                    pullRequests={pullRequests}
                    loading={loading}
                    lastUpdated={lastUpdated}
                    onRefresh={loadData}
                  />
                }
              />
              <Route
                path="/tasks"
                element={
                  <Tasks
                    tasks={tasks}
                    pullRequests={pullRequests}
                    loading={loading}
                    onTaskCreated={loadData}
                  />
                }
              />
              <Route
                path="/tasks/:taskId"
                element={
                  <TaskDetails
                    tasks={tasks}
                    pullRequests={pullRequests}
                    alerts={alerts}
                    onKill={handleKill}
                    onRefresh={loadData}
                  />
                }
              />
              <Route
                path="/security"
                element={<Security alerts={alerts} loading={loading} />}
              />
              <Route
                path="/settings"
                element={<Settings connected={connected} onRefresh={loadData} />}
              />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  );
}
