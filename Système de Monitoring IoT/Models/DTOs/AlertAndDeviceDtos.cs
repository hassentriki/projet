using System.ComponentModel.DataAnnotations;

namespace Système_de_Monitoring_IoT.Models.DTOs;

public record AlertDto(
    long Id,
    int LocationId,
    string LocationName,
    string Metric,
    string Severity,
    double MeasuredValue,
    double ThresholdValue,
    string Message,
    bool IsRead,
    DateTime CreatedAt
);

public record RegisterDeviceTokenRequest(
    [Required] string FcmToken
);
