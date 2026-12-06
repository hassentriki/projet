using System.ComponentModel.DataAnnotations;

namespace Système_de_Monitoring_IoT.Models.Entities;

public enum AlertMetric
{
    Temperature = 0,
    Humidity = 1
}

public enum AlertSeverity
{
    Warning = 0,
    Critical = 1
}

public class Alert
{
    public long Id { get; set; }

    public int LocationId { get; set; }
    public Location Location { get; set; } = null!;

    public AlertMetric Metric { get; set; }
    public AlertSeverity Severity { get; set; } = AlertSeverity.Warning;

    public double MeasuredValue { get; set; }
    public double ThresholdValue { get; set; }

    [MaxLength(500)]
    public string Message { get; set; } = string.Empty;

    public bool IsRead { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
