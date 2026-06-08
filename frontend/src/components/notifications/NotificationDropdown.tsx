import { Link } from 'react-router-dom';
import {
  useDeleteNotificationMutation,
  useMarkAllAsReadMutation,
  useMarkAsReadMutation,
  useNotificationsQuery,
} from '../../api/notificationHooks';
import { NotificationItem } from './NotificationItem';

export function NotificationDropdown({ onClose }: { onClose: () => void }) {
  const { data, isLoading } = useNotificationsQuery(1, 8);
  const markAsRead = useMarkAsReadMutation();
  const markAllAsRead = useMarkAllAsReadMutation();
  const deleteNotification = useDeleteNotificationMutation();

  return (
    <div className="absolute right-0 z-50 mt-2 w-96 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <h3 className="font-semibold text-slate-900">Notifications</h3>
        <button
          type="button"
          onClick={() => void markAllAsRead.mutateAsync()}
          disabled={markAllAsRead.isPending}
          className="text-xs font-medium text-indigo-600 hover:text-indigo-800 disabled:opacity-60"
        >
          Mark all read
        </button>
      </div>

      <div className="max-h-96 overflow-y-auto">
        {isLoading && <p className="px-4 py-6 text-sm text-slate-500">Loading...</p>}
        {!isLoading && data?.items.length === 0 && (
          <p className="px-4 py-6 text-sm text-slate-500">No notifications yet.</p>
        )}
        {data?.items.map((notification) => (
          <NotificationItem
            key={notification.id}
            notification={notification}
            compact
            onMarkRead={(id) => void markAsRead.mutateAsync(id)}
            onDelete={(id) => void deleteNotification.mutateAsync(id)}
          />
        ))}
      </div>

      <div className="border-t border-slate-200 px-4 py-2 text-center">
        <Link
          to="/notifications"
          onClick={onClose}
          className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
        >
          View all notifications
        </Link>
      </div>
    </div>
  );
}
