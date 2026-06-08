namespace HelpDeskLite.Application.DTOs.Notifications;

public class NotificationDto
{
    public Guid Id { get; set; }
    public Guid? TicketId { get; set; }
    public string? TicketNumber { get; set; }
    public string Type { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public bool IsRead { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? ReadAt { get; set; }
}

public class NotificationPreferenceDto
{
    public string NotificationType { get; set; } = string.Empty;
    public bool InAppEnabled { get; set; } = true;
    public bool EmailEnabled { get; set; } = true;
}

public class UpdateNotificationPreferencesRequestDto
{
    public IReadOnlyList<NotificationPreferenceDto> Preferences { get; set; } = [];
}
