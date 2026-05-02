import { Log } from "@campus/logging-middleware";

const DEFAULT_API_BASE_URL = "http://20.207.122.201/evaluation-service";

function apiBaseUrl() {
  return (process.env.API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/$/, "");
}

function authHeader() {
  const token = process.env.AUTH_TOKEN || process.env.LOG_AUTH_TOKEN;

  if (!token) {
    return {};
  }

  return {
    Authorization: token.startsWith("Bearer ") ? token : `Bearer ${token}`
  };
}

export function hasAuthToken() {
  return Boolean(process.env.AUTH_TOKEN || process.env.LOG_AUTH_TOKEN);
}

export async function fetchNotifications(query = {}) {
  const params = new URLSearchParams();

  if (query.limit) {
    params.set("limit", String(query.limit));
  }

  if (query.page) {
    params.set("page", String(query.page));
  }

  if (query.notification_type) {
    params.set("notification_type", query.notification_type);
  }

  const queryString = params.toString();
  const endpoint = `${apiBaseUrl()}/notifications${queryString ? `?${queryString}` : ""}`;

  await Log("backend", "info", "api", "requesting notifications from protected API");

  const response = await fetch(endpoint, {
    method: "GET",
    headers: {
      ...authHeader()
    }
  });

  const body = await response.json();

  if (!response.ok) {
    await Log("backend", "error", "api", `notification API failed with status ${response.status}`);
    throw new Error(`Notification API failed with status ${response.status}`);
  }

  if (!Array.isArray(body.notifications)) {
    await Log("backend", "error", "service", "notification API response did not include notifications array");
    throw new Error("Notification API response did not include notifications array");
  }

  await Log("backend", "info", "service", `received ${body.notifications.length} notifications`);
  return body.notifications;
}

