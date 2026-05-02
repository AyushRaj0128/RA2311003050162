export const TYPE_WEIGHTS = {
  Placement: 3,
  Result: 2,
  Event: 1
};

function timestampMs(notification) {
  const normalized = String(notification.Timestamp ?? "").replace(" ", "T");
  const value = Date.parse(normalized);
  return Number.isFinite(value) ? value : 0;
}

function typeWeight(notification) {
  return TYPE_WEIGHTS[notification.Type] ?? 0;
}

export function priorityKey(notification) {
  return {
    weight: typeWeight(notification),
    timestamp: timestampMs(notification),
    id: String(notification.ID ?? "")
  };
}

export function compareNotifications(left, right) {
  const leftKey = priorityKey(left);
  const rightKey = priorityKey(right);

  if (leftKey.weight !== rightKey.weight) {
    return rightKey.weight - leftKey.weight;
  }

  if (leftKey.timestamp !== rightKey.timestamp) {
    return rightKey.timestamp - leftKey.timestamp;
  }

  return leftKey.id.localeCompare(rightKey.id);
}

export function topPriorityNotifications(notifications, options = {}) {
  const limit = Number.isInteger(options.limit) && options.limit > 0 ? options.limit : 10;
  const viewedIds = options.viewedIds ?? new Set();

  return notifications
    .filter((notification) => notification && notification.ID && !viewedIds.has(notification.ID))
    .toSorted(compareNotifications)
    .slice(0, limit);
}

