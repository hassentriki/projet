using Système_de_Monitoring_IoT.Models.Entities;

namespace Système_de_Monitoring_IoT.Services.Interfaces;

public interface IFcmService
{
    Task SendAlertNotificationAsync(Alert alert, Location location);
}
