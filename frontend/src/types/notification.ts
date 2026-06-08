export type NotificationType =
  | 'TicketCreated'
  | 'TicketAssigned'
  | 'StatusChanged'
  | 'CommentAdded'
  | 'TicketResolved'
  | 'TicketClosed';

export interface Notification {
  id: string;
  ticketId?: string | null;
  ticketNumber?: string | null;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  readAt?: string | null;
}

export interface PagedNotifications {
  items: Notification[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface NotificationPreference {
  notificationType: NotificationType;
  inAppEnabled: boolean;
  emailEnabled: boolean;
}

export interface UpdateNotificationPreferencesRequest {
  preferences: NotificationPreference[];
}
