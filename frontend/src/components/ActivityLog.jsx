import React, { useMemo, useState } from "react";
import { Check, Copy, Search, Terminal } from "lucide-react";
import { formatShortTime } from "../utils/taskHelpers";

const STAGE_COLORS = {
  system: "text-slate-300 bg-slate-500/15 border-slate-500/30",
  investigator: "text-cyan-300 bg-cyan-500/15 border-cyan-500/30",
  analyzer: "text-purple-300 bg-purple-500/15 border-purple-500/30",
  modifier: "text-blue-300 bg-blue-500/15 border-blue-500/30",
  testing: "text-amber-300 bg-amber-500/15 border-amber-500/30",
  verifier: "text-emerald-300 bg-emerald-500/15 border-emerald-500/30",
  security: "text-rose-300 bg-rose-500/15 border-rose-500/30",
  killswitch: "text-red-300 bg-red-500/15 border-red-500/30",
};

export default function ActivityLog({ logs = [] }) {
  const [stageFilter, setStageFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);

  const stages = useMemo(() => {
    const unique = [];
    const seen = new Set();
    for (const l of logs) {
      if (l.stage && !seen.has(l.stage)) {
        seen.add(l.stage);
        unique.push(l.stage);
      }
    }
    return unique;
  }, [logs]);

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (stageFilter !== "ALL" && log.stage !== stageFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          (log.message || "").toLowerCase().includes(q) ||
          (log.stage || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [logs, stageFilter, query]);

  const handleCopyAll = async () => {
    const text = filteredLogs
      .map(
        (l) =>
          `${formatShortTime(l.timestamp)} [${l.stage}] ${l.message}`
      )
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      aria-label="Execution and Live Event Stream"
      className="cp-card bg-[#0B0D12] border border-[#222634] rounded-xl overflow-hidden"
    >
      <div className="bg-[#13161F] border-b border-[#222634] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-purple-400 shrink-0" aria-hidden="true" />
          <h2 className="text-xs font-mono uppercase tracking-wider text-slate-200 font-semibold">
            Execution &amp; Live Event Stream
          </h2>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#0B0D12] border border-[#222634] text-slate-400 tabular-nums">
            {filteredLogs.length}/{logs.length} events
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:flex-initial">
            <Search
              className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter logs..."
              aria-label="Filter execution logs"
              className="w-full sm:w-44 bg-[#0B0D12] border border-[#222634] rounded-lg pl-8 pr-2.5 py-1.5 text-xs font-mono text-slate-200 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleCopyAll}
            disabled={filteredLogs.length === 0}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono bg-[#0B0D12] border border-[#222634] text-slate-300 hover:border-blue-500/50 hover:text-blue-300 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {stages.length > 0 && (
        <div className="px-4 py-2 bg-[#0F1219] border-b border-[#222634] flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStageFilter("ALL")}
            aria-pressed={stageFilter === "ALL"}
            className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition border ${
              stageFilter === "ALL"
                ? "bg-blue-500/15 text-blue-300 border-blue-500/40"
                : "bg-[#0B0D12] text-slate-400 border-[#222634] hover:text-slate-200"
            }`}
          >
            All
          </button>
          {stages.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStageFilter(st)}
              aria-pressed={stageFilter === st}
              className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition border ${
                stageFilter === st
                  ? "bg-purple-500/15 text-purple-300 border-purple-500/40"
                  : "bg-[#0B0D12] text-slate-400 border-[#222634] hover:text-slate-200"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      )}

      <div className="p-3 sm:p-4 font-mono text-xs max-h-80 overflow-y-auto divide-y divide-[#161A25]">
        {logs.length === 0 ? (
          <div className="text-slate-400 py-8 text-center">
            No execution logs recorded yet. Waiting for agent stream...
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="text-slate-400 py-8 text-center">
            No log events match the active filter.
          </div>
        ) : (
          filteredLogs.map((log, i) => {
            const stageTone =
              STAGE_COLORS[(log.stage || "").toLowerCase()] ||
              "text-slate-300 bg-slate-500/10 border-slate-500/30";
            return (
              <div
                key={log.id || i}
                className="flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-3 py-2 px-2 rounded hover:bg-[#13161F]/70 transition"
              >
                <span className="text-slate-500 shrink-0 tabular-nums text-[11px]">
                  {formatShortTime(log.timestamp)}
                </span>
                <span
                  className={`inline-flex items-center w-fit shrink-0 px-2 py-0.5 rounded border text-[11px] font-medium ${stageTone}`}
                >
                  {log.stage}
                </span>
                <span className="text-slate-200 leading-relaxed break-words">
                  {log.message}
                </span>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
