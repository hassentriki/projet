using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Système_de_Monitoring_IoT.Models.DTOs;
using Système_de_Monitoring_IoT.Models.Entities;

namespace Système_de_Monitoring_IoT.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DevicesController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _userManager;

    public DevicesController(UserManager<ApplicationUser> userManager) => _userManager = userManager;

    [HttpPost("register-token")]
    public async Task<IActionResult> RegisterToken([FromBody] RegisterDeviceTokenRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Unauthorized();

        var user = await _userManager.FindByIdAsync(userId);
        if (user is null) return NotFound();

        user.FcmDeviceToken = request.FcmToken;
        var result = await _userManager.UpdateAsync(user);
        if (!result.Succeeded)
            return BadRequest(new { errors = result.Errors.Select(e => e.Description) });

        return Ok(new { message = "FCM device token registered successfully." });
    }

    [HttpDelete("register-token")]
    public async Task<IActionResult> UnregisterToken()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Unauthorized();

        var user = await _userManager.FindByIdAsync(userId);
        if (user is null) return NotFound();

        user.FcmDeviceToken = null;
        await _userManager.UpdateAsync(user);
        return NoContent();
    }
}
