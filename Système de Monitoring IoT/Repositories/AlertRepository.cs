using Microsoft.EntityFrameworkCore;
using Système_de_Monitoring_IoT.Data;
using Système_de_Monitoring_IoT.Models.Entities;
using Système_de_Monitoring_IoT.Repositories.Interfaces;

namespace Système_de_Monitoring_IoT.Repositories;

public class AlertRepository : IAlertRepository
{
    private readonly ApplicationDbContext _db;

    public AlertRepository(ApplicationDbContext db) => _db = db;

    public async Task<Alert> AddAsync(Alert alert)
    {
        _db.Alerts.Add(alert);
        await _db.SaveChangesAsync();
        return alert;
    }

    public async Task<IReadOnlyList<Alert>> GetAlertsAsync(
        int? locationId = null, bool unreadOnly = false, int limit = 100)
    {
        var query = _db.Alerts
            .AsNoTracking()
            .Include(a => a.Location)
            .AsQueryable();

        if (locationId.HasValue)
            query = query.Where(a => a.LocationId == locationId.Value);

        if (unreadOnly)
            query = query.Where(a => !a.IsRead);

        return await query
            .OrderByDescending(a => a.CreatedAt)
            .Take(limit)
            .ToListAsync();
    }

    public async Task<Alert?> GetByIdAsync(long id) =>
        await _db.Alerts.Include(a => a.Location).FirstOrDefaultAsync(a => a.Id == id);

    public async Task UpdateAsync(Alert alert)
    {
        _db.Alerts.Update(alert);
        await _db.SaveChangesAsync();
    }

    public async Task<int> MarkAllAsReadAsync(int? locationId = null)
    {
        var query = _db.Alerts.Where(a => !a.IsRead);
        if (locationId.HasValue)
            query = query.Where(a => a.LocationId == locationId.Value);

        return await query.ExecuteUpdateAsync(s => s.SetProperty(a => a.IsRead, true));
    }
}
