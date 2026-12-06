using System.ComponentModel.DataAnnotations;

namespace Système_de_Monitoring_IoT.Models.DTOs;

public record IngestReadingRequest(
    double Temperature,
    [Range(0, 100)] double Humidity,
    double Latitude,
    double Longitude,
    string? DeviceId,
    DateTime? RecordedAt
);

public record SensorReadingDto(
    long Id,
    int LocationId,
    string LocationName,
    double Temperature,
    double Humidity,
    double Latitude,
    double Longitude,
    string? DeviceId,
    DateTime RecordedAt
);

public record MetricStatsDto(
    double Min,
    double Max,
    double Average
);

public record LocationStatsDto(
    int LocationId,
    string Period,
    int ReadingCount,
    MetricStatsDto? Temperature,
    MetricStatsDto? Humidity
);
