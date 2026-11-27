import React from "react";

export default function Settings() {
  return (
    <div className="bg-[#13161F] border border-[#222634] rounded-xl p-6 space-y-4">
      <h1 className="text-xl font-bold">System Configuration</h1>
      <div className="font-mono text-xs space-y-2 text-slate-300">
        <div>Backend API Endpoint: <span className="text-blue-400">http://localhost:5000/api</span></div>
        <div>WebSocket Stream: <span className="text-emerald-400">ws://localhost:5000/ws</span></div>
        <div>Auto-Merge Pull Requests: <span className="text-red-400">DISABLED (Human Approval Required)</span></div>
      </div>
    </div>
  );
}
