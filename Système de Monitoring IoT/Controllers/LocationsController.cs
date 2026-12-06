using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Système_de_Monitoring_IoT.Models.DTOs;
using Système_de_Monitoring_IoT.Models.Entities;
using Système_de_Monitoring_IoT.Repositories.Interfaces;

namespace Système_de_Monitoring_IoT.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class LocationsController : ControllerBase
{
    private readonly ILocationRepository _locationRepo;

    public LocationsController(ILocationRepository locationRepo) => _locationRepo = locationRepo;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<LocationDto>>> GetAll()
    {
        var locations = await _locationRepo.GetAllAsync();
        return Ok(locations.Select(ToDto));
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<LocationDto>> GetById(int id)
    {
        var location = await _locationRepo.GetByIdAsync(id);
        return location is null ? NotFound() : Ok(ToDto(location));
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<LocationDto>> Create([FromBody] CreateLocationRequest request)
    {
        var location = new Location
        {
            Name = request.Name,
            Description = request.Description,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            ToleranceRadiusMeters = request.ToleranceRadiusMeters,
            MinTemperature = request.MinTemperature,
            MaxTemperature = request.MaxTemperature,
            MinHumidity = request.MinHumidity,
            MaxHumidity = request.MaxHumidity
        };

        await _locationRepo.AddAsync(location);
        return CreatedAtAction(nameof(GetById), new { id = location.Id }, ToDto(location));
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<LocationDto>> Update(int id, [FromBody] UpdateLocationRequest request)
    {
        var location = await _locationRepo.GetByIdAsync(id);
        if (location is null) return NotFound();

        location.Name = request.Name;
        location.Description = request.Description;
        location.Latitude = request.Latitude;
        location.Longitude = request.Longitude;
        location.ToleranceRadiusMeters = request.ToleranceRadiusMeters;
        location.MinTemperature = request.MinTemperature;
        location.MaxTemperature = request.MaxTemperature;
        location.MinHumidity = request.MinHumidity;
        location.MaxHumidity = request.MaxHumidity;
        location.IsActive = request.IsActive;

        await _locationRepo.UpdateAsync(location);
        return Ok(ToDto(location));
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var location = await _locationRepo.GetByIdAsync(id);
        if (location is null) return NotFound();

        await _locationRepo.DeleteAsync(location);
        return NoContent();
    }

    private static LocationDto ToDto(Location l) => new(
        l.Id, l.Name, l.Description, l.Latitude, l.Longitude,
        l.ToleranceRadiusMeters, l.MinTemperature, l.MaxTemperature,
        l.MinHumidity, l.MaxHumidity, l.IsActive, l.CreatedAt
    );
}
