using System.ComponentModel.DataAnnotations;

namespace Système_de_Monitoring_IoT.Models.DTOs;

public record LocationDto(
    int Id,
    string Name,
    string? Description,
    double Latitude,
    double Longitude,
    double ToleranceRadiusMeters,
    double MinTemperature,
    double MaxTemperature,
    double MinHumidity,
    double MaxHumidity,
    bool IsActive,
    DateTime CreatedAt
);

public record CreateLocationRequest(
    [Required, MaxLength(150)] string Name,
    [MaxLength(300)] string? Description,
    double Latitude,
    double Longitude,
    [Range(1, 50000)] double ToleranceRadiusMeters,
    double MinTemperature,
    double MaxTemperature,
    [Range(0, 100)] double MinHumidity,
    [Range(0, 100)] double MaxHumidity
);

public record UpdateLocationRequest(
    [Required, MaxLength(150)] string Name,
    [MaxLength(300)] string? Description,
    double Latitude,
    double Longitude,
    [Range(1, 50000)] double ToleranceRadiusMeters,
    double MinTemperature,
    double MaxTemperature,
    [Range(0, 100)] double MinHumidity,
    [Range(0, 100)] double MaxHumidity,
    bool IsActive
);
