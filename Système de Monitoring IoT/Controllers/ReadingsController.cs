using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Système_de_Monitoring_IoT.Models.DTOs;
using Système_de_Monitoring_IoT.Services.Interfaces;

namespace Système_de_Monitoring_IoT.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ReadingsController : ControllerBase
{
    private readonly IReadingService _readingService;

    public ReadingsController(IReadingService readingService) => _readingService = readingService;

    /// <summary>
    /// Endpoint for IoT sensors to submit temperature, humidity, and GPS coordinates.
    /// </summary>
    [HttpPost]
    [AllowAnonymous]
    public async Task<ActionResult<SensorReadingDto>> Ingest([FromBody] IngestReadingRequest request)
    {
        try
        {
            var reading = await _readingService.IngestReadingAsync(request);
            return Ok(reading);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("location/{locationId:int}")]
    [Authorize]
    public async Task<ActionResult<IReadOnlyList<SensorReadingDto>>> GetByLocation(
        int locationId, [FromQuery] string period = "24h")
    {
        var readings = await _readingService.GetReadingsAsync(locationId, period);
        return Ok(readings);
    }

    [HttpGet("location/{locationId:int}/stats")]
    [Authorize]
    public async Task<ActionResult<LocationStatsDto>> GetStats(
        int locationId, [FromQuery] string period = "24h")
    {
        var stats = await _readingService.GetStatsAsync(locationId, period);
        return Ok(stats);
    }
}
