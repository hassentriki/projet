using Microsoft.EntityFrameworkCore;
using Système_de_Monitoring_IoT.Data;
using Système_de_Monitoring_IoT.Models.Entities;
using Système_de_Monitoring_IoT.Repositories.Interfaces;

namespace Système_de_Monitoring_IoT.Repositories;

public class SensorReadingRepository : ISensorReadingRepository
{
    private readonly ApplicationDbContext _db;

    public SensorReadingRepository(ApplicationDbContext db) => _db = db;

    public async Task<SensorReading> AddAsync(SensorReading reading)
    {
        _db.SensorReadings.Add(reading);
        await _db.SaveChangesAsync();
        return reading;
    }

    public async Task<IReadOnlyList<SensorReading>> GetByLocationAsync(
        int locationId, DateTime fromUtc, DateTime toUtc, int limit = 500)
    {
        return await _db.SensorReadings
            .AsNoTracking()
            .Include(r => r.Location)
            .Where(r => r.LocationId == locationId && r.RecordedAt >= fromUtc && r.RecordedAt <= toUtc)
            .OrderByDescending(r => r.RecordedAt)
            .Take(limit)
            .ToListAsync();
    }
}
