export function getStatusMeta(status) {
  const normalized = (status || "").toLowerCase();

  if (normalized === "completed" || normalized === "verified") {
    return {
      key: "completed",
      label: status === "VERIFIED" ? "VERIFIED" : "Completed",
      tone: "emerald",
      badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
      dotClass: "bg-emerald-400",
    };
  }

  if (normalized === "aborted (security)") {
    return {
      key: "security",
      label: "Aborted (Security)",
      tone: "rose",
      badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/35",
      dotClass: "bg-rose-400",
    };
  }

  if (normalized === "killed") {
    return {
      key: "killed",
      label: "Killed",
      tone: "red",
      badgeClass: "bg-red-500/15 text-red-300 border-red-500/35",
      dotClass: "bg-red-400",
    };
  }

  if (normalized === "failed") {
    return {
      key: "failed",
      label: "Failed",
      tone: "red",
      badgeClass: "bg-red-500/15 text-red-300 border-red-500/35",
      dotClass: "bg-red-400",
    };
  }

  if (normalized === "testing") {
    return {
      key: "testing",
      label: "Testing",
      tone: "purple",
      badgeClass: "bg-purple-500/15 text-purple-300 border-purple-500/35",
      dotClass: "bg-purple-400 animate-pulse",
    };
  }

  if (normalized === "running") {
    return {
      key: "running",
      label: "Running",
      tone: "blue",
      badgeClass: "bg-blue-500/15 text-blue-300 border-blue-500/35",
      dotClass: "bg-blue-400 animate-pulse",
    };
  }

  return {
    key: "pending",
    label: status || "Pending",
    tone: "amber",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/35",
    dotClass: "bg-amber-400",
  };
}

export function isTaskActive(status) {
  const normalized = (status || "").toLowerCase();
  return normalized === "running" || normalized === "testing";
}

export function formatTimestamp(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function formatShortTime(value) {
  if (!value) return "LIVE";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "LIVE";
  return date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

/**
 * Extracts structured insight fields from real AgentLog records emitted by
 * the backend / agent orchestrator without fabricating missing data.
 */
export function extractAnalysisFromLogs(logs = []) {
  const byStage = {};
  for (const log of logs) {
    const stage = (log.stage || "").toLowerCase();
    if (!byStage[stage]) byStage[stage] = [];
    byStage[stage].push(log);
  }

  const systemLogs = byStage.system || [];
  const investigatorLogs = byStage.investigator || [];
  const analyzerLogs = byStage.analyzer || [];
  const modifierLogs = byStage.modifier || [];
  const testingLogs = byStage.testing || [];
  const verifierLogs = byStage.verifier || [];
  const securityLogs = byStage.security || [];
  const killLogs = byStage.killswitch || [];

  // Parse "Target localized: <file> — <analysis>"
  let targetFile = null;
  let rootCauseText = null;
  if (analyzerLogs.length > 0) {
    const raw = analyzerLogs[analyzerLogs.length - 1].message || "";
    const match = raw.match(/^Target localized:\s*([^\s—]+)\s*(?:—|-)\s*([\s\S]+)$/i);
    if (match) {
      targetFile = match[1].trim();
      rootCauseText = match[2].trim();
    } else {
      rootCauseText = raw;
    }
  }

  // Parse "Minimal patch applied to ['src/pricing.py']"
  let affectedFiles = [];
  if (modifierLogs.length > 0) {
    const raw = modifierLogs[modifierLogs.length - 1].message || "";
    const listMatch = raw.match(/\[([^\]]+)\]/);
    if (listMatch) {
      affectedFiles = listMatch[1]
        .split(",")
        .map((s) => s.trim().replace(/^['"]|['"]$/g, ""))
        .filter(Boolean);
    }
  }
  if (affectedFiles.length === 0 && targetFile) {
    affectedFiles = [targetFile];
  }

  // Extract fenced code blocks or diff snippets if present inside analyzer/modifier messages
  const codeSnippets = [];
  for (const log of [...analyzerLogs, ...modifierLogs, ...verifierLogs]) {
    const msg = log.message || "";
    const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    let m;
    while ((m = fenceRegex.exec(msg)) !== null) {
      codeSnippets.push({
        language: m[1] || "diff",
        code: m[2].trimEnd(),
        stage: log.stage,
      });
    }
  }

  // Parse PR URL if present in verifier log
  let verifierPrUrl = null;
  if (verifierLogs.length > 0) {
    const raw = verifierLogs[verifierLogs.length - 1].message || "";
    const urlMatch = raw.match(/https?:\/\/[^\s]+/);
    if (urlMatch) verifierPrUrl = urlMatch[0];
  }

  return {
    systemMessage: systemLogs[0]?.message || null,
    planMessage: systemLogs.find((l) => /plan/i.test(l.message || ""))?.message || null,
    investigatorSummary: investigatorLogs[investigatorLogs.length - 1]?.message || null,
    targetFile,
    rootCauseText,
    modifierSummary: modifierLogs[modifierLogs.length - 1]?.message || null,
    affectedFiles,
    testingSummary: testingLogs[testingLogs.length - 1]?.message || null,
    verifierSummary: verifierLogs[verifierLogs.length - 1]?.message || null,
    verifierPrUrl,
    securityMessage: securityLogs[securityLogs.length - 1]?.message || null,
    killMessage: killLogs[killLogs.length - 1]?.message || null,
    codeSnippets,
  };
}

export function isGitHubUrl(url) {
  if (!url) return false;
  return /^https?:\/\/(www\.)?github\.com\/[^/\s]+\/[^/\s]+/i.test(url.trim());
}

export function isValidGitHubPrUrl(url) {
  if (!url) return false;
  return /^https?:\/\/(www\.)?github\.com\/[^/\s]+\/[^/\s]+\/pull\/\d+/i.test(url.trim());
}
