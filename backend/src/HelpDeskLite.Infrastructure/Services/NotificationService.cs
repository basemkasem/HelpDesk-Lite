using HelpDeskLite.Application.Common;
using HelpDeskLite.Application.DTOs.Notifications;
using HelpDeskLite.Application.Interfaces;
using HelpDeskLite.Domain.Entities;
using HelpDeskLite.Domain.Enums;
using HelpDeskLite.Domain.Exceptions;
using HelpDeskLite.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace HelpDeskLite.Infrastructure.Services;

public class NotificationService(
    AppDbContext context,
    ICurrentUserService currentUserService,
    IUserRepository userRepository,
    IEmailService emailService,
    ILogger<NotificationService> logger) : INotificationService
{
    private static readonly TimeSpan DuplicateWindow = TimeSpan.FromSeconds(60);

    public async Task<PagedResultDto<NotificationDto>> GetNotificationsAsync(
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var userId = RequireUserId();
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = context.Notifications.AsNoTracking()
            .Include(n => n.Ticket)
            .Where(n => n.UserId == userId)
            .OrderByDescending(n => n.CreatedAt);

        var totalCount = await query.CountAsync(cancellationToken);
        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(n => new NotificationDto
            {
                Id = n.Id,
                TicketId = n.TicketId,
                TicketNumber = n.Ticket != null ? n.Ticket.TicketNumber : null,
                Type = n.Type,
                Title = n.Title,
                Message = n.Message,
                IsRead = n.IsRead,
                CreatedAt = n.CreatedAt,
                ReadAt = n.ReadAt
            })
            .ToListAsync(cancellationToken);

        return new PagedResultDto<NotificationDto>
        {
            Items = items,
            Page = page,
            PageSize = pageSize,
            TotalCount = totalCount
        };
    }

    public async Task<int> GetUnreadCountAsync(CancellationToken cancellationToken = default)
    {
        var userId = RequireUserId();
        return await context.Notifications.AsNoTracking()
            .CountAsync(n => n.UserId == userId && !n.IsRead, cancellationToken);
    }

    public async Task MarkAsReadAsync(Guid notificationId, CancellationToken cancellationToken = default)
    {
        var userId = RequireUserId();
        var notification = await context.Notifications
            .FirstOrDefaultAsync(n => n.Id == notificationId && n.UserId == userId, cancellationToken)
            ?? throw new BadRequestException("Notification not found.");

        if (!notification.IsRead)
        {
            notification.IsRead = true;
            notification.ReadAt = DateTime.UtcNow;
            await context.SaveChangesAsync(cancellationToken);
        }
    }

    public async Task MarkAllAsReadAsync(CancellationToken cancellationToken = default)
    {
        var userId = RequireUserId();
        var now = DateTime.UtcNow;
        await context.Notifications
            .Where(n => n.UserId == userId && !n.IsRead)
            .ExecuteUpdateAsync(
                s => s.SetProperty(n => n.IsRead, true).SetProperty(n => n.ReadAt, now),
                cancellationToken);
    }

    public async Task DeleteNotificationAsync(Guid notificationId, CancellationToken cancellationToken = default)
    {
        var userId = RequireUserId();
        var notification = await context.Notifications
            .FirstOrDefaultAsync(n => n.Id == notificationId && n.UserId == userId, cancellationToken)
            ?? throw new BadRequestException("Notification not found.");

        context.Notifications.Remove(notification);
        await context.SaveChangesAsync(cancellationToken);
    }

    public async Task DeleteAllNotificationsAsync(CancellationToken cancellationToken = default)
    {
        var userId = RequireUserId();
        await context.Notifications
            .Where(n => n.UserId == userId)
            .ExecuteDeleteAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<NotificationPreferenceDto>> GetPreferencesAsync(
        CancellationToken cancellationToken = default)
    {
        var userId = RequireUserId();
        var stored = await context.NotificationPreferences.AsNoTracking()
            .Where(p => p.UserId == userId)
            .ToListAsync(cancellationToken);

        return Enum.GetValues<NotificationType>()
            .Select(type =>
            {
                var typeName = type.ToString();
                var pref = stored.FirstOrDefault(p => p.NotificationType == typeName);
                return new NotificationPreferenceDto
                {
                    NotificationType = typeName,
                    InAppEnabled = pref?.InAppEnabled ?? true,
                    EmailEnabled = pref?.EmailEnabled ?? true
                };
            })
            .ToList();
    }

    public async Task UpdatePreferencesAsync(
        UpdateNotificationPreferencesRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var userId = RequireUserId();
        var validTypes = Enum.GetValues<NotificationType>().Select(t => t.ToString()).ToHashSet();

        foreach (var pref in request.Preferences)
        {
            if (!validTypes.Contains(pref.NotificationType))
            {
                throw new BadRequestException($"Invalid notification type: {pref.NotificationType}");
            }

            var existing = await context.NotificationPreferences
                .FirstOrDefaultAsync(
                    p => p.UserId == userId && p.NotificationType == pref.NotificationType,
                    cancellationToken);

            if (existing is null)
            {
                context.NotificationPreferences.Add(new NotificationPreference
                {
                    Id = Guid.NewGuid(),
                    UserId = userId,
                    NotificationType = pref.NotificationType,
                    InAppEnabled = pref.InAppEnabled,
                    EmailEnabled = pref.EmailEnabled
                });
            }
            else
            {
                existing.InAppEnabled = pref.InAppEnabled;
                existing.EmailEnabled = pref.EmailEnabled;
            }
        }

        await context.SaveChangesAsync(cancellationToken);
    }

    public async Task CreateNotificationAsync(
        Guid recipientUserId,
        Guid? ticketId,
        NotificationType type,
        string title,
        string message,
        CancellationToken cancellationToken = default)
    {
        var typeName = type.ToString();
        var since = DateTime.UtcNow.Subtract(DuplicateWindow);

        var isDuplicate = await context.Notifications.AsNoTracking()
            .AnyAsync(
                n => n.UserId == recipientUserId
                     && n.TicketId == ticketId
                     && n.Type == typeName
                     && n.CreatedAt >= since,
                cancellationToken);

        if (isDuplicate)
        {
            return;
        }

        var preference = await context.NotificationPreferences.AsNoTracking()
            .FirstOrDefaultAsync(
                p => p.UserId == recipientUserId && p.NotificationType == typeName,
                cancellationToken);

        var inAppEnabled = preference?.InAppEnabled ?? true;
        var emailEnabled = preference?.EmailEnabled ?? true;

        if (!inAppEnabled && !emailEnabled)
        {
            return;
        }

        Notification? notification = null;
        if (inAppEnabled)
        {
            notification = new Notification
            {
                Id = Guid.NewGuid(),
                UserId = recipientUserId,
                TicketId = ticketId,
                Type = typeName,
                Title = title.Trim(),
                Message = message.Trim(),
                IsRead = false,
                IsEmailSent = false,
                CreatedAt = DateTime.UtcNow
            };
            context.Notifications.Add(notification);
        }

        if (emailEnabled)
        {
            var user = await userRepository.GetByIdAsync(recipientUserId, cancellationToken);
            if (user is not null && user.IsActive)
            {
                try
                {
                    await emailService.SendAsync(user.Email, title, message, cancellationToken);
                    if (notification is not null)
                    {
                        notification.IsEmailSent = true;
                    }
                }
                catch (Exception ex)
                {
                    logger.LogWarning(ex, "Failed to send email notification to {Email}", user.Email);
                }
            }
        }

        if (notification is not null || emailEnabled)
        {
            await context.SaveChangesAsync(cancellationToken);
        }
    }

    private Guid RequireUserId() =>
        currentUserService.UserId ?? throw new UnauthorizedException("User is not authenticated.");
}
