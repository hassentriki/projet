using Système_de_Monitoring_IoT.Models.Entities;

namespace Système_de_Monitoring_IoT.Services.Interfaces;

public interface IGeoService
{
    double CalculateHaversineDistanceMeters(double lat1, double lon1, double lat2, double lon2);
    Location? FindMatchingLocation(double latitude, double longitude, IEnumerable<Location> activeLocations);
}
