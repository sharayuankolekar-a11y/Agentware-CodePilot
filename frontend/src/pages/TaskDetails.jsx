import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BrainCircuit,
  CheckCircle2,
  ExternalLink,
  FileCode2,
  FlaskConical,
  FolderSearch,
  GitBranch,
  GitPullRequest,
  Lock,
  RefreshCw,
  ShieldAlert,
  Wrench,
  Clock,
} from "lucide-react";
import {
  fetchTask,
  fetchTaskLogs,
  fetchTestResults,
} from "../services/api";
import AgentStatus from "../components/AgentStatus";
import ActivityLog from "../components/ActivityLog";
import StatusBadge from "../components/StatusBadge";
import KillSwitch from "../components/KillSwitch";
import CodeBlock from "../components/CodeBlock";
import {
  extractAnalysisFromLogs,
  formatTimestamp,
  isTaskActive,
  isValidGitHubPrUrl,
} from "../utils/taskHelpers";

export default function TaskDetails({
  tasks = [],
  pullRequests = [],
  alerts = [],
  onKill,
  onRefresh,
}) {
  const { taskId } = useParams();
  const taskFromList = tasks.find((t) => t.task_id === taskId);
  const [fallbackTask, setFallbackTask] = useState(null);
  const [logs, setLogs] = useState([]);
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showPrPreview, setShowPrPreview] = useState(false);

  const task = taskFromList || fallbackTask;

  const loadDetails = useCallback(async () => {
    setError(null);
    try {
      const [logsRes, testsRes, taskRes] = await Promise.allSettled([
        fetchTaskLogs(taskId),
        fetchTestResults(taskId),
        taskFromList ? Promise.resolve(taskFromList) : fetchTask(taskId),
      ]);

      if (logsRes.status === "fulfilled" && Array.isArray(logsRes.value)) {
        setLogs(logsRes.value);
      }
      if (testsRes.status === "fulfilled" && Array.isArray(testsRes.value)) {
        setTests(testsRes.value);
      }
      if (!taskFromList && taskRes.status === "fulfilled" && taskRes.value) {
        setFallbackTask(taskRes.value);
      } else if (!taskFromList && taskRes.status === "rejected") {
        setError(taskRes.reason?.message || `Task ${taskId} not found`);
      }
    } finally {
      setLoading(false);
    }
  }, [taskId, taskFromList]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails, tasks]);

  const latestStage = logs.length > 0 ? logs[logs.length - 1].stage : "System";
  const completedStages = useMemo(
    () => Array.from(new Set(logs.map((l) => l.stage).filter(Boolean))),
    [logs]
  );
  const insights = useMemo(() => extractAnalysisFromLogs(logs), [logs]);
  const taskPr = pullRequests.find((pr) => pr.task_id === taskId) || null;
  const taskAlerts = alerts.filter((al) => al.task_id === taskId);
  const isActive = isTaskActive(task?.status);

  const handleRefreshAll = async () => {
    await loadDetails();
    if (onRefresh) await onRefresh();
  };

  if (loading && !task) {
    return (
      <div className="space-y-4 animate-pulse" aria-busy="true">
        <div className="h-6 w-48 bg-slate-800 rounded" />
        <div className="h-24 bg-[#13161F] border border-[#222634] rounded-xl" />
        <div className="h-48 bg-[#13161F] border border-[#222634] rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Bar / Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <Link
            to="/tasks"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-blue-400 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Tasks</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-blue-500/15 text-blue-300 border border-blue-500/30">
              {taskId}
            </span>
            <StatusBadge status={task?.status || "Running"} />
            {task?.created_at && (
              <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-400 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                {formatTimestamp(task.created_at)}
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white break-words">
            {task ? task.issue_title : "Task Details"}
          </h1>

          {task?.repository_url && (
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400">
              <GitBranch className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
              <span className="break-all">{task.repository_url}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRefreshAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg bg-[#13161F] border border-[#222634] hover:border-slate-600 text-xs font-mono text-slate-200 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          {isActive && onKill && (
            <KillSwitch activeTaskId={taskId} onKill={onKill} />
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-rose-500/10 border border-rose-500/40 p-4 text-sm text-rose-200"
        >
          {error}
        </div>
      )}

      {/* Agent FSM Pipeline */}
      <AgentStatus
        currentStage={latestStage}
        status={task?.status || "Running"}
        completedStages={completedStages}
      />

      {/* Security Alert Banner if this task triggered a block */}
      {(taskAlerts.length > 0 || insights.securityMessage) && (
        <section
          aria-label="Security block details"
          className="rounded-xl bg-rose-500/10 border border-rose-500/40 p-4 sm:p-5 space-y-2"
        >
          <div className="flex items-center gap-2 text-rose-300 font-mono text-xs font-bold uppercase">
            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Security Guardrail Triggered</span>
          </div>
          {taskAlerts.length > 0 ? (
            taskAlerts.map((al) => (
              <p key={al.id} className="text-sm text-rose-100">
                <strong className="font-mono">{al.alert_type} ({al.severity}):</strong>{" "}
                {al.description}
              </p>
            ))
          ) : (
            <p className="text-sm text-rose-100">{insights.securityMessage}</p>
          )}
        </section>
      )}

      {/* Structured AI Analysis & Verification Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 1. Issue Summary */}
        <section className="cp-card bg-[#13161F] border border-[#222634] rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-mono uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <FolderSearch className="w-4 h-4 text-blue-400" aria-hidden="true" />
              <span>Issue Summary &amp; Repository Scan</span>
            </h2>
          </div>
          <div className="bg-[#0B0D12] border border-[#222634] rounded-lg p-3.5 text-sm text-slate-200 leading-relaxed">
            {task?.issue_description || (
              <span className="text-slate-500 italic">No issue description provided.</span>
            )}
          </div>
          <div className="space-y-1.5 text-xs font-mono text-slate-400">
            {insights.systemMessage && (
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{insights.systemMessage}</span>
              </div>
            )}
            {insights.investigatorSummary && (
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{insights.investigatorSummary}</span>
              </div>
            )}
          </div>
        </section>

        {/* 2. Root Cause Analysis & Relevant Code Files */}
        <section className="cp-card bg-[#13161F] border border-[#222634] rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-mono uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <BrainCircuit className="w-4 h-4 text-purple-400" aria-hidden="true" />
              <span>Root Cause Analysis</span>
            </h2>
            {insights.targetFile && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30 font-mono text-[11px]">
                <FileCode2 className="w-3 h-3" aria-hidden="true" />
                {insights.targetFile}
              </span>
            )}
          </div>

          {insights.rootCauseText ? (
            <div className="bg-[#0B0D12] border border-[#222634] rounded-lg p-3.5 text-sm text-slate-200 leading-relaxed whitespace-pre-wrap break-words">
              {insights.rootCauseText}
            </div>
          ) : (
            <div className="bg-[#0B0D12] border border-[#222634] rounded-lg p-4 text-xs font-mono text-slate-500">
              {isActive
                ? "Analyzer stage pending or currently inspecting codebase..."
                : "No root cause analysis recorded for this run."}
            </div>
          )}

          {insights.affectedFiles.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase text-slate-400">
                Relevant Code Files
              </div>
              <div className="flex flex-wrap gap-1.5">
                {insights.affectedFiles.map((file) => (
                  <span
                    key={file}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0B0D12] border border-[#222634] text-xs font-mono text-blue-300"
                  >
                    <FileCode2 className="w-3.5 h-3.5 text-blue-400" aria-hidden="true" />
                    {file}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* 3. Suggested Code Changes & Diff Presentation */}
      <section className="cp-card bg-[#13161F] border border-[#222634] rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-mono uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <Wrench className="w-4 h-4 text-blue-400" aria-hidden="true" />
            <span>Suggested Code Changes &amp; Patch Status</span>
          </h2>
          {taskPr?.branch_name && (
            <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-[#0B0D12] border border-[#222634] text-slate-300">
              branch: {taskPr.branch_name}
            </span>
          )}
        </div>

        {insights.codeSnippets.length > 0 ? (
          <div className="space-y-3">
            {insights.codeSnippets.map((snippet, idx) => (
              <CodeBlock
                key={idx}
                title={insights.targetFile || `${snippet.stage} Output`}
                language={snippet.language}
                code={snippet.code}
              />
            ))}
          </div>
        ) : insights.modifierSummary ? (
          <div className="space-y-3">
            <div className="bg-[#0B0D12] border border-[#222634] rounded-lg p-3.5 text-sm font-mono text-slate-200">
              {insights.modifierSummary}
            </div>
            <CodeBlock
              title={insights.targetFile || "Patch Summary"}
              language="diff"
              isDiff
              code={[
                `--- a/${insights.targetFile || "target_file"}`,
                `+++ b/${insights.targetFile || "target_file"}`,
                `@@ Patch applied in isolated workspace (${taskPr?.branch_name || "fix/" + taskId.toLowerCase()}) @@`,
                `+ ${insights.modifierSummary}`,
              ].join("\n")}
            />
          </div>
        ) : (
          <div className="bg-[#0B0D12] border border-[#222634] rounded-lg p-4 text-xs font-mono text-slate-500">
            {isActive
              ? "Waiting for Modifier stage to generate minimal patch..."
              : "No code patch was applied for this task."}
          </div>
        )}
      </section>

      {/* 4. Test Results & 5. Proposed Solution / PR Verification */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="cp-card bg-[#13161F] border border-[#222634] rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-mono uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span>Test Suite Results</span>
            </h2>
            {tests.length > 0 && (
              <StatusBadge
                status={tests[tests.length - 1].failed === 0 ? "completed" : "Failed"}
                size="xs"
              />
            )}
          </div>

          {tests.length === 0 ? (
            <div className="bg-[#0B0D12] border border-[#222634] rounded-lg p-4 text-xs font-mono text-slate-500">
              {insights.testingSummary || "No test results recorded yet."}
            </div>
          ) : (
            <div className="space-y-3">
              {tests.map((tr) => {
                const total = tr.total_tests || tr.passed + tr.failed || 0;
                const pct = total > 0 ? Math.round((tr.passed / total) * 100) : 0;
                return (
                  <div
                    key={tr.id}
                    className="bg-[#0B0D12] border border-[#222634] rounded-lg p-4 space-y-3"
                  >
                    <div className="grid grid-cols-3 gap-2 font-mono text-center">
                      <div className="rounded-lg bg-[#13161F] border border-[#222634] p-2.5">
                        <div className="text-[11px] text-slate-400">TOTAL</div>
                        <div className="text-lg font-bold text-white tabular-nums">{total}</div>
                      </div>
                      <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/25 p-2.5">
                        <div className="text-[11px] text-emerald-300">PASSED</div>
                        <div className="text-lg font-bold text-emerald-400 tabular-nums">{tr.passed}</div>
                      </div>
                      <div className="rounded-lg bg-rose-500/10 border border-rose-500/25 p-2.5">
                        <div className="text-[11px] text-rose-300">FAILED</div>
                        <div className="text-lg font-bold text-rose-400 tabular-nums">{tr.failed}</div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-mono text-slate-400 tabular-nums">
                        <span>Sandbox Pass Rate</span>
                        <span>{pct}%</span>
                      </div>
                      <div
                        className="h-2 rounded-full bg-[#181C28] overflow-hidden"
                        role="progressbar"
                        aria-valuenow={pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label="Test suite pass percentage"
                      >
                        <div
                          className={`h-full transition-all ${
                            tr.failed === 0 ? "bg-emerald-500" : "bg-amber-500"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="cp-card bg-[#13161F] border border-[#222634] rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-mono uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <GitPullRequest className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              <span>Proposed Solution &amp; Verification</span>
            </h2>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 shrink-0">
              <Lock className="w-3 h-3" aria-hidden="true" />
              Human PR Gate
            </span>
          </div>

          {insights.verifierSummary ? (
            <div className="bg-[#0B0D12] border border-[#222634] rounded-lg p-3.5 text-sm text-slate-200 leading-relaxed break-words">
              {insights.verifierSummary}
            </div>
          ) : (
            <div className="bg-[#0B0D12] border border-[#222634] rounded-lg p-4 text-xs font-mono text-slate-500">
              {isActive
                ? "Awaiting final Verifier stage..."
                : "Verification did not complete for this run."}
            </div>
          )}

          {(taskPr || insights.verifierPrUrl) && (() => {
            const prUrl = taskPr?.pr_url || insights.verifierPrUrl;
            const hasExternalPr = isValidGitHubPrUrl(prUrl);

            return (
              <div className="space-y-3">
                <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-semibold text-emerald-300">
                      <span>
                        {taskPr
                          ? `Pull Request #${taskPr.pr_number} (${taskPr.status})`
                          : "Prepared Pull Request"}
                      </span>
                      {!hasExternalPr && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-normal">
                          Local Demo PR
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-mono text-slate-300 truncate">
                      {taskPr?.branch_name || prUrl}
                    </div>
                  </div>

                  {hasExternalPr ? (
                    <a
                      href={prUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B0D12] border border-emerald-500/40 text-xs font-mono text-emerald-300 hover:bg-emerald-500/20 transition shrink-0"
                    >
                      <span>Review PR</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowPrPreview((v) => !v)}
                      aria-expanded={showPrPreview}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B0D12] border border-emerald-500/40 text-xs font-mono text-emerald-300 hover:bg-emerald-500/20 transition shrink-0"
                    >
                      <span>{showPrPreview ? "Hide PR Preview" : "Preview PR"}</span>
                    </button>
                  )}
                </div>

                {!hasExternalPr && showPrPreview && (
                  <div className="rounded-lg bg-[#0B0D12] border border-[#222634] p-3.5 text-xs font-mono space-y-2 text-slate-300">
                    <div className="text-amber-300 font-semibold">
                      Local Simulation Mode (No GitHub PR Pushed)
                    </div>
                    <p className="text-slate-400 font-sans leading-relaxed">
                      The backend agent prepared this PR locally under the Human PR Gate without pushing to GitHub because the task targets a demo/root URL (<code className="font-mono text-slate-300">{prUrl}</code>). Provide a full <code className="font-mono text-slate-300">https://github.com/owner/repo</code> URL when creating a task to associate a repository path.
                    </p>
                    <div className="pt-1 space-y-1 text-[11px] text-slate-400">
                      <div>Branch: <span className="text-slate-200">{taskPr?.branch_name || `fix/${taskId.toLowerCase()}`}</span></div>
                      <div>Repository: <span className="text-slate-200">{task?.repository_url}</span></div>
                      {insights.affectedFiles.length > 0 && (
                        <div>Files: <span className="text-blue-300">{insights.affectedFiles.join(", ")}</span></div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </section>
      </div>

      {/* Live Execution Stream */}
      <ActivityLog logs={logs} />
    </div>
  );
}
