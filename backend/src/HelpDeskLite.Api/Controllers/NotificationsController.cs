using HelpDeskLite.Api.Authorization;
using HelpDeskLite.Application.Common;
using HelpDeskLite.Application.DTOs.Notifications;
using HelpDeskLite.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HelpDeskLite.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = PolicyNames.Employee)]
public class NotificationsController(INotificationService notificationService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<ApiResponse<object>>> GetNotifications(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var result = await notificationService.GetNotificationsAsync(page, pageSize, cancellationToken);
        return Ok(ApiResponse<object>.Ok(result));
    }

    [HttpGet("unread-count")]
    public async Task<ActionResult<ApiResponse<object>>> GetUnreadCount(CancellationToken cancellationToken)
    {
        var count = await notificationService.GetUnreadCountAsync(cancellationToken);
        return Ok(ApiResponse<object>.Ok(new { count }));
    }

    [HttpPatch("{id:guid}/read")]
    public async Task<ActionResult<ApiResponse<object>>> MarkAsRead(Guid id, CancellationToken cancellationToken)
    {
        await notificationService.MarkAsReadAsync(id, cancellationToken);
        return Ok(ApiResponse<object>.Ok(new { success = true }));
    }

    [HttpPatch("read-all")]
    public async Task<ActionResult<ApiResponse<object>>> MarkAllAsRead(CancellationToken cancellationToken)
    {
        await notificationService.MarkAllAsReadAsync(cancellationToken);
        return Ok(ApiResponse<object>.Ok(new { success = true }));
    }

    [HttpDelete("{id:guid}")]
    public async Task<ActionResult<ApiResponse<object>>> DeleteNotification(Guid id, CancellationToken cancellationToken)
    {
        await notificationService.DeleteNotificationAsync(id, cancellationToken);
        return Ok(ApiResponse<object>.Ok(new { success = true }));
    }

    [HttpDelete]
    public async Task<ActionResult<ApiResponse<object>>> DeleteAll(CancellationToken cancellationToken)
    {
        await notificationService.DeleteAllNotificationsAsync(cancellationToken);
        return Ok(ApiResponse<object>.Ok(new { success = true }));
    }

    [HttpGet("preferences")]
    public async Task<ActionResult<ApiResponse<object>>> GetPreferences(CancellationToken cancellationToken)
    {
        var preferences = await notificationService.GetPreferencesAsync(cancellationToken);
        return Ok(ApiResponse<object>.Ok(preferences));
    }

    [HttpPut("preferences")]
    public async Task<ActionResult<ApiResponse<object>>> UpdatePreferences(
        [FromBody] UpdateNotificationPreferencesRequestDto request,
        CancellationToken cancellationToken)
    {
        await notificationService.UpdatePreferencesAsync(request, cancellationToken);
        var preferences = await notificationService.GetPreferencesAsync(cancellationToken);
        return Ok(ApiResponse<object>.Ok(preferences));
    }
}
