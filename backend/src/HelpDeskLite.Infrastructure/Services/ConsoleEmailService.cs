using HelpDeskLite.Application.Interfaces;
using Microsoft.Extensions.Logging;

namespace HelpDeskLite.Infrastructure.Services;

public class ConsoleEmailService(
    ILogger<ConsoleEmailService> logger,
    IAuditService auditService) : IEmailService
{
    public async Task SendAsync(string toEmail, string subject, string body, CancellationToken cancellationToken = default)
    {
        logger.LogInformation(
            "EMAIL STUB -> To: {ToEmail}, Subject: {Subject}, Body: {Body}",
            toEmail,
            subject,
            body);

        await auditService.LogAsync(
            null,
            "EmailSent",
            "Email",
            toEmail,
            $"{{\"subject\":\"{subject}\"}}",
            cancellationToken);
    }
}
