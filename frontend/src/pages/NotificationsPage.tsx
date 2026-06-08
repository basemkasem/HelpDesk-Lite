import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  useDeleteAllNotificationsMutation,
  useDeleteNotificationMutation,
  useMarkAllAsReadMutation,
  useMarkAsReadMutation,
  useNotificationsQuery,
} from '../api/notificationHooks';
import { Pagination } from '../components/dashboard/Pagination';
import { NotificationItem } from '../components/notifications/NotificationItem';

export function NotificationsPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading, error } = useNotificationsQuery(page, 15);
  const markAsRead = useMarkAsReadMutation();
  const markAllAsRead = useMarkAllAsReadMutation();
  const deleteNotification = useDeleteNotificationMutation();
  const deleteAll = useDeleteAllNotificationsMutation();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="text-sm text-slate-600">Your in-app notification history.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/notifications/preferences"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50"
          >
            Preferences
          </Link>
          <button
            type="button"
            onClick={() => void markAllAsRead.mutateAsync()}
            disabled={markAllAsRead.isPending}
            className="rounded-lg border border-indigo-600 px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-60"
          >
            Mark all read
          </button>
          <button
            type="button"
            onClick={() => void deleteAll.mutateAsync()}
            disabled={deleteAll.isPending}
            className="rounded-lg border border-red-300 px-4 py-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-60"
          >
            Delete all
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error instanceof Error ? error.message : 'Failed to load notifications'}
        </p>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {isLoading && <p className="px-4 py-8 text-slate-600">Loading notifications...</p>}
        {!isLoading && data?.items.length === 0 && (
          <p className="px-4 py-8 text-center text-slate-600">No notifications.</p>
        )}
        {data?.items.map((notification) => (
          <NotificationItem
            key={notification.id}
            notification={notification}
            onMarkRead={(id) => void markAsRead.mutateAsync(id)}
            onDelete={(id) => void deleteNotification.mutateAsync(id)}
          />
        ))}
      </div>

      {data && (
        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          totalCount={data.totalCount}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
