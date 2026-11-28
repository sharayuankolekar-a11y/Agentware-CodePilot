import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, GitBranch, FolderGit2, GitPullRequest, Clock } from "lucide-react";
import StatusBadge from "./StatusBadge";
import { formatTimestamp, isGitHubUrl } from "../utils/taskHelpers";

export default function TaskCard({ task, pullRequest = null }) {
  const isRemoteGitHub = isGitHubUrl(task.repository_url);

  return (
    <article className="cp-card group bg-[#13161F] border border-[#222634] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-blue-500/45 hover:bg-[#161A25] transition">
      <div className="min-w-0 space-y-2 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-300 border border-blue-500/25">
            {task.task_id}
          </span>
          <StatusBadge status={task.status} size="xs" />
          {pullRequest && (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30">
              <GitPullRequest className="w-3 h-3" aria-hidden="true" />
              PR #{pullRequest.pr_number}
            </span>
          )}
          {task.created_at && (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-400 tabular-nums">
              <Clock className="w-3 h-3 text-slate-500" aria-hidden="true" />
              {formatTimestamp(task.created_at)}
            </span>
          )}
        </div>

        <div>
          <h3 className="font-semibold text-slate-100 text-base leading-snug group-hover:text-white transition">
            {task.issue_title}
          </h3>
          {task.issue_description && (
            <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
              {task.issue_description}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-xs font-mono text-slate-400 min-w-0">
          {isRemoteGitHub ? (
            <GitBranch className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
          ) : (
            <FolderGit2 className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
          )}
          <span className="truncate">{task.repository_url}</span>
        </div>
      </div>

      <div className="flex items-center sm:justify-end shrink-0">
        <Link
          to={"/tasks/" + task.task_id}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg bg-[#0B0D12] border border-[#222634] text-xs font-mono font-medium text-slate-200 hover:text-blue-300 hover:border-blue-500/50 hover:bg-blue-500/10 transition w-full sm:w-auto"
        >
          <span>Inspect Run</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
