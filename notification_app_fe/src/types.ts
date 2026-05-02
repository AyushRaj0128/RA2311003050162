export type NotificationType = "Event" | "Result" | "Placement";
export type TypeFilter = "All" | NotificationType;

export interface CampusNotification {
  ID: string;
  Type: NotificationType;
  Message: string;
  Timestamp: string;
}

export interface NotificationResponse {
  notifications: CampusNotification[];
}

