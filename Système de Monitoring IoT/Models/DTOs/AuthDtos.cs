using System.ComponentModel.DataAnnotations;

namespace Système_de_Monitoring_IoT.Models.DTOs;

public record LoginRequest(
    [Required, EmailAddress] string Email,
    [Required] string Password
);

public class RegisterRequest
{
    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required, MinLength(6)]
    public string Password { get; set; } = string.Empty;

    [Required, Compare(nameof(Password), ErrorMessage = "Passwords do not match.")]
    public string ConfirmPassword { get; set; } = string.Empty;

    public string? FullName { get; set; }
}

public record AuthResponse(
    string Token,
    DateTime ExpiresAt,
    UserDto User
);
