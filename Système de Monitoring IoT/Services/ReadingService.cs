using Système_de_Monitoring_IoT.Models.DTOs;
using Système_de_Monitoring_IoT.Models.Entities;
using Système_de_Monitoring_IoT.Repositories.Interfaces;
using Système_de_Monitoring_IoT.Services.Interfaces;

namespace Système_de_Monitoring_IoT.Services;

public class ReadingService : IReadingService
{
    private readonly ILocationRepository _locationRepo;
    private readonly ISensorReadingRepository _readingRepo;
    private readonly IAlertRepository _alertRepo;
    private readonly IGeoService _geoService;
    private readonly IFcmService _fcmService;

    public ReadingService(
        ILocationRepository locationRepo,
        ISensorReadingRepository readingRepo,
        IAlertRepository alertRepo,
        IGeoService geoService,
        IFcmService fcmService)
    {
        _locationRepo = locationRepo;
        _readingRepo = readingRepo;
        _alertRepo = alertRepo;
        _geoService = geoService;
        _fcmService = fcmService;
    }

    public async Task<SensorReadingDto> IngestReadingAsync(IngestReadingRequest request)
    {
        var activeLocations = await _locationRepo.GetAllAsync(activeOnly: true);
        var matchedLocation = _geoService.FindMatchingLocation(request.Latitude, request.Longitude, activeLocations);

        if (matchedLocation is null)
        {
            throw new InvalidOperationException(
                $"No active monitoring site found within GPS tolerance radius for coordinates ({request.Latitude}, {request.Longitude}).");
        }

        var reading = new SensorReading
        {
            LocationId = matchedLocation.Id,
            Temperature = request.Temperature,
            Humidity = request.Humidity,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            DeviceId = request.DeviceId,
            RecordedAt = request.RecordedAt?.ToUniversalTime() ?? DateTime.UtcNow
        };

        await _readingRepo.AddAsync(reading);

        await EvaluateThresholdsAsync(matchedLocation, reading);

        return new SensorReadingDto(
            reading.Id,
            matchedLocation.Id,
            matchedLocation.Name,
            reading.Temperature,
            reading.Humidity,
            reading.Latitude,
            reading.Longitude,
            reading.DeviceId,
            reading.RecordedAt
        );
    }

    public async Task<IReadOnlyList<SensorReadingDto>> GetReadingsAsync(int locationId, string period = "24h")
    {
        var (fromUtc, toUtc) = ResolvePeriod(period);
        var readings = await _readingRepo.GetByLocationAsync(locationId, fromUtc, toUtc);

        return readings.Select(r => new SensorReadingDto(
            r.Id,
            r.LocationId,
            r.Location.Name,
            r.Temperature,
            r.Humidity,
            r.Latitude,
            r.Longitude,
            r.DeviceId,
            r.RecordedAt
        )).ToList();
    }

    public async Task<LocationStatsDto> GetStatsAsync(int locationId, string period = "24h")
    {
        var (fromUtc, toUtc) = ResolvePeriod(period);
        var readings = await _readingRepo.GetByLocationAsync(locationId, fromUtc, toUtc, limit: 10000);

        if (readings.Count == 0)
        {
            return new LocationStatsDto(locationId, period, 0, null, null);
        }

        var tempStats = new MetricStatsDto(
            Math.Round(readings.Min(r => r.Temperature), 2),
            Math.Round(readings.Max(r => r.Temperature), 2),
            Math.Round(readings.Average(r => r.Temperature), 2)
        );

        var humidityStats = new MetricStatsDto(
            Math.Round(readings.Min(r => r.Humidity), 2),
            Math.Round(readings.Max(r => r.Humidity), 2),
            Math.Round(readings.Average(r => r.Humidity), 2)
        );

        return new LocationStatsDto(locationId, period, readings.Count, tempStats, humidityStats);
    }

    private async Task EvaluateThresholdsAsync(Location location, SensorReading reading)
    {
        var alerts = new List<Alert>();

        if (reading.Temperature > location.MaxTemperature)
        {
            alerts.Add(CreateAlert(location, AlertMetric.Temperature, reading.Temperature, location.MaxTemperature,
                $"Temperature ({reading.Temperature:F1}°C) exceeded maximum threshold ({location.MaxTemperature:F1}°C) at {location.Name}."));
        }
        else if (reading.Temperature < location.MinTemperature)
        {
            alerts.Add(CreateAlert(location, AlertMetric.Temperature, reading.Temperature, location.MinTemperature,
                $"Temperature ({reading.Temperature:F1}°C) dropped below minimum threshold ({location.MinTemperature:F1}°C) at {location.Name}."));
        }

        if (reading.Humidity > location.MaxHumidity)
        {
            alerts.Add(CreateAlert(location, AlertMetric.Humidity, reading.Humidity, location.MaxHumidity,
                $"Humidity ({reading.Humidity:F1}%) exceeded maximum threshold ({location.MaxHumidity:F1}%) at {location.Name}."));
        }
        else if (reading.Humidity < location.MinHumidity)
        {
            alerts.Add(CreateAlert(location, AlertMetric.Humidity, reading.Humidity, location.MinHumidity,
                $"Humidity ({reading.Humidity:F1}%) dropped below minimum threshold ({location.MinHumidity:F1}%) at {location.Name}."));
        }

        foreach (var alert in alerts)
        {
            await _alertRepo.AddAsync(alert);
            await _fcmService.SendAlertNotificationAsync(alert, location);
        }
    }

    private static Alert CreateAlert(
        Location location, AlertMetric metric, double measured, double threshold, string message)
    {
        var diff = Math.Abs(measured - threshold);
        var severity = diff >= 5.0 ? AlertSeverity.Critical : AlertSeverity.Warning;

        return new Alert
        {
            LocationId = location.Id,
            Metric = metric,
            Severity = severity,
            MeasuredValue = measured,
            ThresholdValue = threshold,
            Message = message
        };
    }

    private static (DateTime fromUtc, DateTime toUtc) ResolvePeriod(string period)
    {
        var toUtc = DateTime.UtcNow;
        var fromUtc = period.ToLowerInvariant() switch
        {
            "7d" => toUtc.AddDays(-7),
            "30d" => toUtc.AddDays(-30),
            _ => toUtc.AddHours(-24)
        };
        return (fromUtc, toUtc);
    }
}
