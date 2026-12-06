using Microsoft.AspNetCore.Identity;

namespace Système_de_Monitoring_IoT.Models.Entities;

public class ApplicationUser : IdentityUser
{
    public string FullName { get; set; } = string.Empty;
    public string? FcmDeviceToken { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
