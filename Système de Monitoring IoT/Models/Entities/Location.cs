using System.ComponentModel.DataAnnotations;

namespace Système_de_Monitoring_IoT.Models.Entities;

public class Location
{
    public int Id { get; set; }

    [Required]
    [MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(300)]
    public string? Description { get; set; }

    public double Latitude { get; set; }
    public double Longitude { get; set; }

    /// <summary>
    /// GPS tolerance radius in meters for matching incoming sensor readings to this site.
    /// </summary>
    public double ToleranceRadiusMeters { get; set; } = 100.0;

    public double MinTemperature { get; set; } = 15.0;
    public double MaxTemperature { get; set; } = 30.0;
    public double MinHumidity { get; set; } = 30.0;
    public double MaxHumidity { get; set; } = 70.0;

    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<SensorReading> SensorReadings { get; set; } = new List<SensorReading>();
    public ICollection<Alert> Alerts { get; set; } = new List<Alert>();
}
