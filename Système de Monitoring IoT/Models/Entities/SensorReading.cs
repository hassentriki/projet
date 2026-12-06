namespace Système_de_Monitoring_IoT.Models.Entities;

public class SensorReading
{
    public long Id { get; set; }

    public int LocationId { get; set; }
    public Location Location { get; set; } = null!;

    public double Temperature { get; set; }
    public double Humidity { get; set; }

    public double Latitude { get; set; }
    public double Longitude { get; set; }

    public string? DeviceId { get; set; }
    public DateTime RecordedAt { get; set; } = DateTime.UtcNow;
}
