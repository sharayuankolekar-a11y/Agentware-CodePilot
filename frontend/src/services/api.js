const API_BASE = "http://localhost:5000/api";

export async function fetchTasks() {
  const res = await fetch(API_BASE + "/tasks/");
  return res.json();
}

export async function createTask(payload) {
  const res = await fetch(API_BASE + "/tasks/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function killTask(taskId) {
  const res = await fetch(API_BASE + "/tasks/" + taskId + "/kill", {
    method: "POST",
  });
  return res.json();
}

export async function fetchTaskLogs(taskId) {
  const res = await fetch(API_BASE + "/monitoring/logs/" + taskId);
  return res.json();
}

export async function fetchTestResults(taskId) {
  const res = await fetch(API_BASE + "/monitoring/tests/" + taskId);
  return res.json();
}

export async function fetchSecurityAlerts() {
  const res = await fetch(API_BASE + "/monitoring/security-alerts");
  return res.json();
}

export async function fetchPullRequests() {
  const res = await fetch(API_BASE + "/github/pull-requests");
  return res.json();
}
