using System.ComponentModel.DataAnnotations;
using SIE.Api.Validation;

namespace SIE.Api.DTOs.Auth;

public class LoginRequest
{
    [Required(ErrorMessage = "Email is required.")]
    [EmailAddress(ErrorMessage = "Email format is invalid.")]
    [MaxLength(190)]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Password is required.")]
    [MaxLength(100)]
    public string Password { get; set; } = string.Empty;
}