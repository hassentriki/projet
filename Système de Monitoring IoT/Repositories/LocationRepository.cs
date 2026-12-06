using Microsoft.EntityFrameworkCore;
using Système_de_Monitoring_IoT.Data;
using Système_de_Monitoring_IoT.Models.Entities;
using Système_de_Monitoring_IoT.Repositories.Interfaces;

namespace Système_de_Monitoring_IoT.Repositories;

public class LocationRepository : ILocationRepository
{
    private readonly ApplicationDbContext _db;

    public LocationRepository(ApplicationDbContext db) => _db = db;

    public async Task<IReadOnlyList<Location>> GetAllAsync(bool activeOnly = false)
    {
        var query = _db.Locations.AsNoTracking();
        if (activeOnly)
            query = query.Where(l => l.IsActive);

        return await query.OrderBy(l => l.Name).ToListAsync();
    }

    public async Task<Location?> GetByIdAsync(int id) =>
        await _db.Locations.FindAsync(id);

    public async Task<Location> AddAsync(Location location)
    {
        _db.Locations.Add(location);
        await _db.SaveChangesAsync();
        return location;
    }

    public async Task UpdateAsync(Location location)
    {
        _db.Locations.Update(location);
        await _db.SaveChangesAsync();
    }

    public async Task DeleteAsync(Location location)
    {
        _db.Locations.Remove(location);
        await _db.SaveChangesAsync();
    }
}
