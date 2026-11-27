import React from "react";
import SecurityAlert from "../components/SecurityAlert";

export default function Security({ alerts = [] }) {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Security &amp; Guardrails</h1>
        <p className="text-sm text-slate-400">Prompt Injection Defense, Secret Scanner &amp; Sandbox Policy</p>
      </div>
      {alerts.length === 0 ? (
        <div className="bg-[#13161F] border border-[#222634] rounded-xl p-6 text-sm text-slate-400">
          Zero security violations detected. Human approval gate for Pull Requests is enforced.
        </div>
      ) : (
        alerts.map((a) => <SecurityAlert key={a.id} alert={a} />)
      )}
    </div>
  );
}
