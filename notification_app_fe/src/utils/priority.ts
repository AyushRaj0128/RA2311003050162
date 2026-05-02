import type { CampusNotification } from "../types";

const TYPE_WEIGHTS = {
  Placement: 3,
  Result: 2,
  Event: 1
} as const;

function timestampMs(notification: CampusNotification) {
  const normalized = notification.Timestamp.replace(" ", "T");
  const parsed = Date.parse(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function sortByPriority(left: CampusNotification, right: CampusNotification) {
  const weightDiff = TYPE_WEIGHTS[right.Type] - TYPE_WEIGHTS[left.Type];

  if (weightDiff !== 0) {
    return weightDiff;
  }

  const timeDiff = timestampMs(right) - timestampMs(left);

  if (timeDiff !== 0) {
    return timeDiff;
  }

  return left.ID.localeCompare(right.ID);
}

export function getPriorityNotifications(
  notifications: CampusNotification[],
  viewedIds: Set<string>,
  limit: number
) {
  return notifications
    .filter((notification) => !viewedIds.has(notification.ID))
    .slice()
    .sort(sortByPriority)
    .slice(0, limit);
}
