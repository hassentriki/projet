using Système_de_Monitoring_IoT.Models.Entities;

namespace Système_de_Monitoring_IoT.Repositories.Interfaces;

public interface ILocationRepository
{
    Task<IReadOnlyList<Location>> GetAllAsync(bool activeOnly = false);
    Task<Location?> GetByIdAsync(int id);
    Task<Location> AddAsync(Location location);
    Task UpdateAsync(Location location);
    Task DeleteAsync(Location location);
}
