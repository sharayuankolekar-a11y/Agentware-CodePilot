import React from "react";

export default function ActivityLog({ logs = [] }) {
  return (
    <div className="bg-[#0B0D12] border border-[#222634] rounded-xl p-4 font-mono text-xs">
      <div className="text-slate-400 uppercase mb-2 flex justify-between">
        <span>Execution &amp; Live Event Stream</span>
        <span>{logs.length} events</span>
      </div>
      <div className="space-y-1.5 max-h-64 overflow-y-auto">
        {logs.length === 0 ? (
          <div className="text-slate-500 py-4 text-center">No execution logs yet...</div>
        ) : (
          logs.map((log, i) => (
            <div key={log.id || i} className="flex gap-3 py-1 border-b border-[#181C28]">
              <span className="text-slate-500 shrink-0">
                {log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : "LIVE"}
              </span>
              <span className="text-purple-400 shrink-0">[{log.stage}]</span>
              <span className="text-slate-200">{log.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
