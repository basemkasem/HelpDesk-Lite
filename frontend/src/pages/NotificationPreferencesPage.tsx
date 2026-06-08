import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  useNotificationPreferencesQuery,
  useUpdatePreferencesMutation,
} from '../api/notificationHooks';
import type { NotificationPreference } from '../types/notification';

const typeLabels: Record<string, string> = {
  TicketCreated: 'Ticket created',
  TicketAssigned: 'Ticket assigned',
  StatusChanged: 'Status changed',
  CommentAdded: 'Comment added',
  TicketResolved: 'Ticket resolved',
  TicketClosed: 'Ticket closed',
};

export function NotificationPreferencesPage() {
  const { data, isLoading, error } = useNotificationPreferencesQuery();
  const updatePreferences = useUpdatePreferencesMutation();
  const [preferences, setPreferences] = useState<NotificationPreference[]>([]);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data) {
      setPreferences(data);
    }
  }, [data]);

  const toggle = (type: string, field: 'inAppEnabled' | 'emailEnabled') => {
    setPreferences((prev) =>
      prev.map((p) =>
        p.notificationType === type ? { ...p, [field]: !p[field] } : p,
      ),
    );
    setSaved(false);
  };

  const handleSave = async () => {
    await updatePreferences.mutateAsync({ preferences });
    setSaved(true);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link to="/notifications" className="text-sm text-indigo-600 hover:text-indigo-800">
          ← Back to notifications
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Notification preferences</h1>
        <p className="text-sm text-slate-600">
          Choose how you receive updates for each event type. All channels are enabled by default.
        </p>
      </div>

      {isLoading && <p className="text-slate-600">Loading preferences...</p>}
      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error instanceof Error ? error.message : 'Failed to load preferences'}
        </p>
      )}

      <div className="space-y-4">
        {preferences.map((pref) => (
          <div
            key={pref.notificationType}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <h3 className="font-medium text-slate-900">
              {typeLabels[pref.notificationType] ?? pref.notificationType}
            </h3>
            <div className="mt-3 flex flex-wrap gap-6 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={pref.inAppEnabled}
                  onChange={() => toggle(pref.notificationType, 'inAppEnabled')}
                />
                In-app
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={pref.emailEnabled}
                  onChange={() => toggle(pref.notificationType, 'emailEnabled')}
                />
                Email
              </label>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={updatePreferences.isPending}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {updatePreferences.isPending ? 'Saving...' : 'Save preferences'}
        </button>
        {saved && <span className="text-sm text-emerald-600">Preferences saved.</span>}
      </div>
    </div>
  );
}
