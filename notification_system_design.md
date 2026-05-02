# Notification System Design

## Stage 1

### Objective

Build a priority inbox that returns the top unread campus notifications so users can see the most important updates first.

### Notification Source

Notifications are fetched from the protected notification API. The application does not store notifications in a database and does not create notification records itself.

### Priority Model

Each notification receives a deterministic priority key based on type importance and recency:

| Type | Weight |
| --- | ---: |
| Placement | 3 |
| Result | 2 |
| Event | 1 |

The ranking algorithm:

1. Excludes notifications already marked as viewed.
2. Normalizes timestamps to milliseconds.
3. Sorts by type weight descending.
4. Breaks ties by most recent timestamp.
5. Breaks any remaining ties by notification ID for stable output.
6. Returns the requested top `n` results, with Stage 1 defaulting to `10`.

This keeps important placement notifications above result and event notifications while still preserving freshness inside each priority tier.

### Maintaining Top N With Incoming Notifications

For a stream of incoming notifications, the efficient approach is to keep a min-heap of size `n` using the same priority key:

1. Compute the priority key for every new unread notification.
2. If the heap has fewer than `n` items, insert it.
3. If the heap is full and the new key is greater than the current minimum key, replace the minimum item.
4. When a user views a notification, remove that ID from the unread set and refill from the next best candidate.

The submitted Stage 1 script ranks the fetched API response in memory because the task does not require database queries.

### Stage 1 Files

- `notification_app_be/src/priorityService.js`: pure ranking logic.
- `notification_app_be/src/notificationClient.js`: protected API client.
- `notification_app_be/src/priorityInbox.js`: executable Stage 1 script that prints the top 10 notifications.

## Stage 2

### Objective

Build a responsive React application on `http://localhost:3000` that shows:

- Priority notifications on one page.
- All notifications on another page.
- Top `n` priority selection.
- Notification type filtering.
- Pagination for the all-notifications view.
- New versus viewed status using frontend state.

### Frontend Architecture

The frontend uses React, TypeScript, Vite, and Material UI.

Key modules:

- `src/services/notifications.ts`: fetches notification data from the protected API using `limit`, `page`, and `notification_type`.
- `src/utils/priority.ts`: applies the same priority model used in Stage 1.
- `src/hooks/useViewedNotifications.ts`: stores viewed notification IDs in `localStorage`.
- `src/services/logger.ts`: routes frontend lifecycle and API events through the reusable logging middleware.
- `src/App.tsx`: renders the responsive Material UI application.

### Viewed State

The API response does not include a viewed flag, so the frontend owns this state. A notification starts as new when its ID is absent from local storage. When a user marks a notification or visible page as viewed, the ID is stored locally and the UI updates immediately.

### Logging Integration

Both the Stage 1 script and the React app call `Log(stack, level, package, message)` from `logging_middleware`. Calls are placed around API requests, successful responses, filter changes, page changes, and user state changes.

### Error Handling

The frontend shows a recoverable error state if the protected API rejects the request, the token is missing, or the network request fails. The Vite dev server proxies `/evaluation-service` to the test host so the app can run from the required `localhost:3000` origin.

