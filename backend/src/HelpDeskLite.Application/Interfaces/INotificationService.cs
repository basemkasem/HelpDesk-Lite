using HelpDeskLite.Application.Common;
using HelpDeskLite.Application.DTOs.Notifications;
using HelpDeskLite.Domain.Enums;

namespace HelpDeskLite.Application.Interfaces;

public interface INotificationService
{
    Task<PagedResultDto<NotificationDto>> GetNotificationsAsync(int page, int pageSize, CancellationToken cancellationToken = default);
    Task<int> GetUnreadCountAsync(CancellationToken cancellationToken = default);
    Task MarkAsReadAsync(Guid notificationId, CancellationToken cancellationToken = default);
    Task MarkAllAsReadAsync(CancellationToken cancellationToken = default);
    Task DeleteNotificationAsync(Guid notificationId, CancellationToken cancellationToken = default);
    Task DeleteAllNotificationsAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<NotificationPreferenceDto>> GetPreferencesAsync(CancellationToken cancellationToken = default);
    Task UpdatePreferencesAsync(UpdateNotificationPreferencesRequestDto request, CancellationToken cancellationToken = default);
    Task CreateNotificationAsync(
        Guid recipientUserId,
        Guid? ticketId,
        NotificationType type,
        string title,
        string message,
        CancellationToken cancellationToken = default);
}
