using System.ComponentModel.DataAnnotations;

namespace Système_de_Monitoring_IoT.Models.DTOs;

public record UserDto(
    string Id,
    string Email,
    string FullName,
    IList<string> Roles,
    bool HasFcmToken,
    DateTime CreatedAt
);

public record CreateUserRequest(
    [Required, EmailAddress] string Email,
    [Required, MinLength(6)] string Password,
    [Required] string FullName,
    [Required] string Role
);

public record UpdateUserRequest(
    [Required] string FullName,
    [Required] string Role
);
