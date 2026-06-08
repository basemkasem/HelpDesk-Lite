import { Link } from 'react-router-dom';
import type { Notification } from '../../types/notification';

const typeIcons: Record<string, string> = {
  TicketCreated: '📝',
  TicketAssigned: '👤',
  StatusChanged: '↻',
  CommentAdded: '💬',
  TicketResolved: '✓',
  TicketClosed: '■',
};

export function NotificationItem({
  notification,
  onMarkRead,
  onDelete,
  compact = false,
}: {
  notification: Notification;
  onMarkRead?: (id: string) => void;
  onDelete?: (id: string) => void;
  compact?: boolean;
}) {
  return (
    <div
      className={`flex gap-3 border-b border-slate-100 px-3 py-3 last:border-b-0 ${
        notification.isRead ? 'bg-white' : 'bg-indigo-50/60'
      }`}
    >
      <span className="mt-0.5 text-lg" aria-hidden>
        {typeIcons[notification.type] ?? '🔔'}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium text-slate-900">{notification.title}</p>
        <p className={`text-slate-600 ${compact ? 'line-clamp-2 text-xs' : 'text-sm'}`}>
          {notification.message}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {new Date(notification.createdAt).toLocaleString()}
          {notification.ticketNumber && (
            <>
              {' · '}
              <Link
                to={`/tickets/${notification.ticketId}`}
                className="text-indigo-600 hover:text-indigo-800"
                onClick={() => !notification.isRead && onMarkRead?.(notification.id)}
              >
                {notification.ticketNumber}
              </Link>
            </>
          )}
        </p>
      </div>
      <div className="flex flex-col gap-1">
        {!notification.isRead && onMarkRead && (
          <button
            type="button"
            onClick={() => onMarkRead(notification.id)}
            className="text-xs text-indigo-600 hover:text-indigo-800"
          >
            Read
          </button>
        )}
        {onDelete && (
          <button
            type="button"
            onClick={() => onDelete(notification.id)}
            className="text-xs text-slate-500 hover:text-red-600"
          >
            Delete
          </button>
        )}
      </div>
    </div>
  );
}
