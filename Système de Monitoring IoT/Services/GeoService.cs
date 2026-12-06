using Système_de_Monitoring_IoT.Models.Entities;
using Système_de_Monitoring_IoT.Services.Interfaces;

namespace Système_de_Monitoring_IoT.Services;

public class GeoService : IGeoService
{
    private const double EarthRadiusMeters = 6_371_000.0;

    public double CalculateHaversineDistanceMeters(double lat1, double lon1, double lat2, double lon2)
    {
        var dLat = DegreesToRadians(lat2 - lat1);
        var dLon = DegreesToRadians(lon2 - lon1);

        var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                Math.Cos(DegreesToRadians(lat1)) * Math.Cos(DegreesToRadians(lat2)) *
                Math.Sin(dLon / 2) * Math.Sin(dLon / 2);

        var c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
        return EarthRadiusMeters * c;
    }

    public Location? FindMatchingLocation(double latitude, double longitude, IEnumerable<Location> activeLocations)
    {
        Location? closest = null;
        double closestDistance = double.MaxValue;

        foreach (var location in activeLocations)
        {
            var distance = CalculateHaversineDistanceMeters(latitude, longitude, location.Latitude, location.Longitude);
            if (distance <= location.ToleranceRadiusMeters && distance < closestDistance)
            {
                closest = location;
                closestDistance = distance;
            }
        }

        return closest;
    }

    private static double DegreesToRadians(double degrees) => degrees * Math.PI / 180.0;
}
