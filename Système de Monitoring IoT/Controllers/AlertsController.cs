using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Système_de_Monitoring_IoT.Models.DTOs;
using Système_de_Monitoring_IoT.Models.Entities;
using Système_de_Monitoring_IoT.Repositories.Interfaces;

namespace Système_de_Monitoring_IoT.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class AlertsController : ControllerBase
{
    private readonly IAlertRepository _alertRepo;

    public AlertsController(IAlertRepository alertRepo) => _alertRepo = alertRepo;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<AlertDto>>> GetAlerts(
        [FromQuery] int? locationId = null,
        [FromQuery] bool unreadOnly = false)
    {
        var alerts = await _alertRepo.GetAlertsAsync(locationId, unreadOnly);
        return Ok(alerts.Select(ToDto));
    }

    [HttpPatch("{id:long}/read")]
    public async Task<ActionResult<AlertDto>> MarkAsRead(long id)
    {
        var alert = await _alertRepo.GetByIdAsync(id);
        if (alert is null) return NotFound();

        alert.IsRead = true;
        await _alertRepo.UpdateAsync(alert);
        return Ok(ToDto(alert));
    }

    [HttpPatch("read-all")]
    public async Task<ActionResult<object>> MarkAllAsRead([FromQuery] int? locationId = null)
    {
        var updatedCount = await _alertRepo.MarkAllAsReadAsync(locationId);
        return Ok(new { updatedCount });
    }

    private static AlertDto ToDto(Alert a) => new(
        a.Id,
        a.LocationId,
        a.Location.Name,
        a.Metric.ToString(),
        a.Severity.ToString(),
        a.MeasuredValue,
        a.ThresholdValue,
        a.Message,
        a.IsRead,
        a.CreatedAt
    );
}
