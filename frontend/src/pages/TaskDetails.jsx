import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { fetchTaskLogs, fetchTestResults } from "../services/api";
import AgentStatus from "../components/AgentStatus";
import ActivityLog from "../components/ActivityLog";

export default function TaskDetails({ tasks }) {
  const { taskId } = useParams();
  const task = tasks.find((t) => t.task_id === taskId);
  const [logs, setLogs] = useState([]);
  const [tests, setTests] = useState([]);

  useEffect(() => {
    fetchTaskLogs(taskId).then(setLogs).catch(() => {});
    fetchTestResults(taskId).then(setTests).catch(() => {});
  }, [taskId, tasks]);

  const latestStage = logs.length > 0 ? logs[logs.length - 1].stage : "System";

  return (
    <div className="space-y-6">
      <div>
        <span className="font-mono text-xs text-blue-400">{taskId}</span>
        <h1 className="text-2xl font-bold">{task ? task.issue_title : "Task Details"}</h1>
        <p className="text-sm text-slate-400 mt-1">{task?.issue_description}</p>
      </div>

      <AgentStatus currentStage={latestStage} status={task?.status || "Running"} />
      <ActivityLog logs={logs} />

      <div className="bg-[#13161F] border border-[#222634] rounded-xl p-4">
        <h2 className="text-xs font-mono uppercase text-slate-400 mb-3">Test Suite Results</h2>
        {tests.length === 0 ? (
          <p className="text-xs text-slate-500 font-mono">No test results recorded yet.</p>
        ) : (
          tests.map((tr) => (
            <div key={tr.id} className="flex gap-6 font-mono text-sm">
              <span>Total: <strong>{tr.total_tests}</strong></span>
              <span className="text-emerald-400">Passed: <strong>{tr.passed}</strong></span>
              <span className="text-red-400">Failed: <strong>{tr.failed}</strong></span>
              <span>Status: <strong>{tr.status}</strong></span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
