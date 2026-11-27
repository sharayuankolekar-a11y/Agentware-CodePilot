import React, { useState, useEffect, useCallback } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import TaskDetails from "./pages/TaskDetails";
import Security from "./pages/Security";
import Settings from "./pages/Settings";
import { fetchTasks, fetchSecurityAlerts, killTask } from "./services/api";
import { useAgentStatus } from "./hooks/useAgentStatus";

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [alerts, setAlerts] = useState([]);

  const loadData = useCallback(() => {
    fetchTasks().then(setTasks).catch(() => {});
    fetchSecurityAlerts().then(setAlerts).catch(() => {});
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const { connected } = useAgentStatus(loadData);

  const activeTasks = tasks.filter((t) => t.status === "Running" || t.status === "testing");
  const activeTaskId = activeTasks.length > 0 ? activeTasks[0].task_id : null;

  const handleKill = async (taskId) => {
    await killTask(taskId);
    loadData();
  };

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#0B0D12] text-slate-100">
        <Navbar connected={connected} activeCount={activeTasks.length} activeTaskId={activeTaskId} onKill={handleKill} />
        <div className="flex">
          <Sidebar />
          <main className="flex-1 p-6 max-w-6xl mx-auto">
            <Routes>
              <Route path="/" element={<Dashboard tasks={tasks} alerts={alerts} />} />
              <Route path="/tasks" element={<Tasks tasks={tasks} onTaskCreated={loadData} />} />
              <Route path="/tasks/:taskId" element={<TaskDetails tasks={tasks} />} />
              <Route path="/security" element={<Security alerts={alerts} />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  );
}
