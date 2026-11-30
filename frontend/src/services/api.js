export const API_BASE = (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000") + "/api";

async function parseJsonSafe(res) {
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const message = data?.detail || data?.message || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export async function fetchTasks() {
  const res = await fetch(API_BASE + "/tasks/");
  return parseJsonSafe(res);
}

export async function fetchTask(taskId) {
  const res = await fetch(API_BASE + "/tasks/" + encodeURIComponent(taskId));
  return parseJsonSafe(res);
}

export async function createTask(payload) {
  const res = await fetch(API_BASE + "/tasks/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseJsonSafe(res);
}

export async function killTask(taskId) {
  const res = await fetch(API_BASE + "/tasks/" + encodeURIComponent(taskId) + "/kill", {
    method: "POST",
  });
  return parseJsonSafe(res);
}

export async function fetchTaskLogs(taskId) {
  const res = await fetch(API_BASE + "/monitoring/logs/" + encodeURIComponent(taskId));
  return parseJsonSafe(res);
}

export async function fetchTestResults(taskId) {
  const res = await fetch(API_BASE + "/monitoring/tests/" + encodeURIComponent(taskId));
  return parseJsonSafe(res);
}

export async function fetchSecurityAlerts() {
  const res = await fetch(API_BASE + "/monitoring/security-alerts");
  return parseJsonSafe(res);
}

export async function fetchPullRequests() {
  const res = await fetch(API_BASE + "/github/pull-requests");
  return parseJsonSafe(res);
}

export async function fetchRepoInfo(repoUrl) {
  const params = new URLSearchParams({ repo_url: repoUrl });
  const res = await fetch(API_BASE + "/github/repo?" + params.toString());
  return parseJsonSafe(res);
}

export async function fetchGitHubIssue(repoUrl, issueNumber) {
  const params = new URLSearchParams({
    repo_url: repoUrl,
    issue_number: String(issueNumber),
  });
  const res = await fetch(API_BASE + "/github/issue?" + params.toString());
  return parseJsonSafe(res);
}
