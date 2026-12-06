using FirebaseAdmin;
using FirebaseAdmin.Messaging;
using Microsoft.EntityFrameworkCore;
using Système_de_Monitoring_IoT.Data;
using Système_de_Monitoring_IoT.Models.Entities;
using Système_de_Monitoring_IoT.Services.Interfaces;

namespace Système_de_Monitoring_IoT.Services;

public class FcmService : IFcmService
{
    private readonly ApplicationDbContext _db;
    private readonly ILogger<FcmService> _logger;

    public FcmService(ApplicationDbContext db, ILogger<FcmService> logger)
    {
        _db = db;
        _logger = logger;
    }

    public async Task SendAlertNotificationAsync(Alert alert, Location location)
    {
        if (FirebaseApp.DefaultInstance is null)
        {
            _logger.LogWarning("FirebaseApp is not initialized. Skipping FCM push for Alert {AlertId}.", alert.Id);
            return;
        }

        var tokens = await _db.Users
            .AsNoTracking()
            .Where(u => !string.IsNullOrEmpty(u.FcmDeviceToken))
            .Select(u => u.FcmDeviceToken!)
            .Distinct()
            .ToListAsync();

        if (tokens.Count == 0)
        {
            _logger.LogInformation("No registered FCM device tokens found. Skipping push notification.");
            return;
        }

        var message = new MulticastMessage
        {
            Tokens = tokens,
            Notification = new Notification
            {
                Title = $"IoT Alert: {location.Name}",
                Body = alert.Message
            },
            Data = new Dictionary<string, string>
            {
                ["alertId"] = alert.Id.ToString(),
                ["locationId"] = location.Id.ToString(),
                ["locationName"] = location.Name,
                ["metric"] = alert.Metric.ToString(),
                ["severity"] = alert.Severity.ToString(),
                ["measuredValue"] = alert.MeasuredValue.ToString("F2"),
                ["thresholdValue"] = alert.ThresholdValue.ToString("F2")
            }
        };

        try
        {
            var response = await FirebaseMessaging.DefaultInstance.SendEachForMulticastAsync(message);
            _logger.LogInformation(
                "FCM multicast sent for Alert {AlertId}: {SuccessCount} succeeded, {FailureCount} failed.",
                alert.Id, response.SuccessCount, response.FailureCount);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send FCM notification for Alert {AlertId}.", alert.Id);
        }
    }
}
