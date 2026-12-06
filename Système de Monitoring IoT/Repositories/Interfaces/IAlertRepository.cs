using Système_de_Monitoring_IoT.Models.Entities;

namespace Système_de_Monitoring_IoT.Repositories.Interfaces;

public interface IAlertRepository
{
    Task<Alert> AddAsync(Alert alert);
    Task<IReadOnlyList<Alert>> GetAlertsAsync(int? locationId = null, bool unreadOnly = false, int limit = 100);
    Task<Alert?> GetByIdAsync(long id);
    Task UpdateAsync(Alert alert);
    Task<int> MarkAllAsReadAsync(int? locationId = null);
}
