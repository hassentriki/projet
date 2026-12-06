using Système_de_Monitoring_IoT.Models.Entities;

namespace Système_de_Monitoring_IoT.Repositories.Interfaces;

public interface ISensorReadingRepository
{
    Task<SensorReading> AddAsync(SensorReading reading);
    Task<IReadOnlyList<SensorReading>> GetByLocationAsync(int locationId, DateTime fromUtc, DateTime toUtc, int limit = 500);
}
