using System.ComponentModel.DataAnnotations;
using SIE.Api.Validation;

namespace SIE.Api.DTOs.Auth;

public class ChangePasswordRequest
{
    [Required(ErrorMessage = "Current password is required.")]
    [MaxLength(100)]
    public string CurrentPassword { get; set; } = string.Empty;

    [Required(ErrorMessage = "New password is required.")]
    [StrongPassword]
    public string NewPassword { get; set; } = string.Empty;
}