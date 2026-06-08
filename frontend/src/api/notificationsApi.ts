import type { ApiResponse } from '../types/auth';
import type {
  NotificationPreference,
  PagedNotifications,
  UpdateNotificationPreferencesRequest,
} from '../types/notification';
import { apiClient } from './client';
import { getApiErrorMessage } from './httpErrors';

export async function getNotifications(page = 1, pageSize = 20): Promise<PagedNotifications> {
  try {
    const { data } = await apiClient.get<ApiResponse<PagedNotifications>>('/api/notifications', {
      params: { page, pageSize },
    });
    if (!data.success || !data.data) {
      throw new Error(data.error?.message ?? 'Failed to load notifications');
    }
    return data.data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Failed to load notifications'));
  }
}

export async function getUnreadCount(): Promise<number> {
  try {
    const { data } = await apiClient.get<ApiResponse<{ count: number }>>('/api/notifications/unread-count');
    if (!data.success || !data.data) {
      throw new Error(data.error?.message ?? 'Failed to load unread count');
    }
    return data.data.count;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Failed to load unread count'));
  }
}

export async function markAsRead(id: string): Promise<void> {
  try {
    const { data } = await apiClient.patch<ApiResponse<{ success: boolean }>>(
      `/api/notifications/${id}/read`,
    );
    if (!data.success) {
      throw new Error(data.error?.message ?? 'Failed to mark notification as read');
    }
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Failed to mark notification as read'));
  }
}

export async function markAllAsRead(): Promise<void> {
  try {
    const { data } = await apiClient.patch<ApiResponse<{ success: boolean }>>(
      '/api/notifications/read-all',
    );
    if (!data.success) {
      throw new Error(data.error?.message ?? 'Failed to mark all as read');
    }
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Failed to mark all as read'));
  }
}

export async function deleteNotification(id: string): Promise<void> {
  try {
    const { data } = await apiClient.delete<ApiResponse<{ success: boolean }>>(
      `/api/notifications/${id}`,
    );
    if (!data.success) {
      throw new Error(data.error?.message ?? 'Failed to delete notification');
    }
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Failed to delete notification'));
  }
}

export async function deleteAllNotifications(): Promise<void> {
  try {
    const { data } = await apiClient.delete<ApiResponse<{ success: boolean }>>('/api/notifications');
    if (!data.success) {
      throw new Error(data.error?.message ?? 'Failed to delete notifications');
    }
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Failed to delete notifications'));
  }
}

export async function getNotificationPreferences(): Promise<NotificationPreference[]> {
  try {
    const { data } = await apiClient.get<ApiResponse<NotificationPreference[]>>(
      '/api/notifications/preferences',
    );
    if (!data.success || !data.data) {
      throw new Error(data.error?.message ?? 'Failed to load preferences');
    }
    return data.data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Failed to load preferences'));
  }
}

export async function updateNotificationPreferences(
  request: UpdateNotificationPreferencesRequest,
): Promise<NotificationPreference[]> {
  try {
    const { data } = await apiClient.put<ApiResponse<NotificationPreference[]>>(
      '/api/notifications/preferences',
      request,
    );
    if (!data.success || !data.data) {
      throw new Error(data.error?.message ?? 'Failed to update preferences');
    }
    return data.data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Failed to update preferences'));
  }
}
