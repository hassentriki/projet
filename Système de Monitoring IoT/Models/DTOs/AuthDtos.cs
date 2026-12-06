using System.ComponentModel.DataAnnotations;

namespace Système_de_Monitoring_IoT.Models.DTOs;

public record LoginRequest(
    [Required, EmailAddress] string Email,
    [Required] string Password
);

public record RegisterRequest(
    [Required, EmailAddress] string Email,
    [Required, MinLength(6)] string Password,
    [Required] string FullName
);

public record AuthResponse(
    string Token,
    DateTime ExpiresAt,
    UserDto User
);
