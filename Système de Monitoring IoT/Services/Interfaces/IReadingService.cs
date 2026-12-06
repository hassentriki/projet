using Système_de_Monitoring_IoT.Models.DTOs;

namespace Système_de_Monitoring_IoT.Services.Interfaces;

public interface IReadingService
{
    Task<SensorReadingDto> IngestReadingAsync(IngestReadingRequest request);
    Task<IReadOnlyList<SensorReadingDto>> GetReadingsAsync(int locationId, string period = "24h");
    Task<LocationStatsDto> GetStatsAsync(int locationId, string period = "24h");
}
