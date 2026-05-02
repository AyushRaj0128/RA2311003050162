import { useCallback, useMemo, useState } from "react";
import { appLog } from "../services/logger";

const STORAGE_KEY = "campus-notifications-viewed";

function loadViewedIds() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const parsed = stored ? (JSON.parse(stored) as unknown) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : []);
  } catch {
    return new Set<string>();
  }
}

function persistViewedIds(ids: Set<string>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]));
}

export function useViewedNotifications() {
  const [viewedIds, setViewedIds] = useState<Set<string>>(() => loadViewedIds());

  const markViewed = useCallback((id: string) => {
    setViewedIds((current) => {
      const next = new Set(current);
      next.add(id);
      persistViewedIds(next);
      appLog("info", "state", "marked notification as viewed");
      return next;
    });
  }, []);

  const markManyViewed = useCallback((ids: string[]) => {
    setViewedIds((current) => {
      const next = new Set(current);
      ids.forEach((id) => next.add(id));
      persistViewedIds(next);
      appLog("info", "state", `marked ${ids.length} notifications as viewed`);
      return next;
    });
  }, []);

  const resetViewed = useCallback(() => {
    const next = new Set<string>();
    persistViewedIds(next);
    setViewedIds(next);
    appLog("warn", "state", "cleared viewed notification state");
  }, []);

  return useMemo(
    () => ({
      viewedIds,
      markViewed,
      markManyViewed,
      resetViewed
    }),
    [markManyViewed, markViewed, resetViewed, viewedIds]
  );
}

