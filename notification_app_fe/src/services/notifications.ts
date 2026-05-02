import type { CampusNotification, NotificationResponse, NotificationType } from "../types";
import { appLog } from "./logger";

const DEFAULT_API_BASE_URL = "/evaluation-service";

export interface NotificationQuery {
  limit?: number;
  page?: number;
  notificationType?: NotificationType;
  signal?: AbortSignal;
}

export interface AllNotificationQuery {
  notificationType?: NotificationType;
  signal?: AbortSignal;
  maxPages?: number;
}

function apiBaseUrl() {
  return (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/$/, "");
}

function authHeaders(): Record<string, string> {
  const token = import.meta.env.VITE_AUTH_TOKEN || "";

  if (!token) {
    return {};
  }

  return {
    Authorization: token.startsWith("Bearer ") ? token : `Bearer ${token}`
  };
}

export async function getNotifications(query: NotificationQuery): Promise<CampusNotification[]> {
  const params = new URLSearchParams();

  if (query.limit) {
    params.set("limit", String(query.limit));
  }

  if (query.page) {
    params.set("page", String(query.page));
  }

  if (query.notificationType) {
    params.set("notification_type", query.notificationType);
  }

  const path = `${apiBaseUrl()}/notifications${params.toString() ? `?${params.toString()}` : ""}`;

  appLog("info", "api", "fetching notifications");

  const response = await fetch(path, {
    method: "GET",
    headers: {
      ...authHeaders()
    },
    signal: query.signal
  });

  let body: NotificationResponse;
  try {
    body = (await response.json()) as NotificationResponse;
  } catch {
    appLog("error", "api", "notification API returned invalid JSON");
    throw new Error("The notification API returned invalid JSON.");
  }

  if (!response.ok) {
    appLog("error", "api", `notification API failed with status ${response.status}`);
    throw new Error(`Notification request failed with status ${response.status}.`);
  }

  if (!Array.isArray(body.notifications)) {
    appLog("error", "api", "notification API response is missing notifications");
    throw new Error("Notification response is missing the notifications list.");
  }

  appLog("info", "api", `loaded ${body.notifications.length} notifications`);
  return body.notifications;
}

export async function getAllNotifications(query: AllNotificationQuery = {}) {
  const pageSize = 10;
  const maxPages = query.maxPages ?? 25;
  const allNotifications: CampusNotification[] = [];

  for (let page = 1; page <= maxPages; page += 1) {
    const pageNotifications = await getNotifications({
      limit: pageSize,
      page,
      notificationType: query.notificationType,
      signal: query.signal
    });

    allNotifications.push(...pageNotifications);

    if (pageNotifications.length < pageSize) {
      break;
    }
  }

  appLog("info", "api", `loaded ${allNotifications.length} total notifications`);
  return allNotifications;
}
