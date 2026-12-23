using System.ComponentModel.DataAnnotations;
using SIE.Api.DTOs.Common;
using SIE.Api.DTOs.Users;
using SIE.Api.Models.Enums;
using SIE.Api.Validation;

namespace SIE.Api.DTOs.Users;

public class UserListItemDto
{
    public int Id { get; set; }

    public string FirstName { get; set; } = string.Empty;

    public string LastName { get; set; } = string.Empty;

    public string FullName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string? Phone { get; set; }

    public string Role { get; set; } = string.Empty;

    public int? DepartmentId { get; set; }

    public string? DepartmentName { get; set; }

    public int? ManagerId { get; set; }

    public string? ManagerName { get; set; }

    public bool IsActive { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? LastLoginAt { get; set; }

    public int IntegrationTotal { get; set; }

    public int IntegrationCompleted { get; set; }

    public int IntegrationInProgress { get; set; }

    public int IntegrationPercentage { get; set; }

    public string IntegrationState { get; set; } = "NotStarted";
}

public class UserDetailsDto
{
    public UserProfileDto Profile { get; set; } = new();

    public int DirectReportsCount { get; set; }

    public int TotalAssignments { get; set; }

    public int CompletedAssignments { get; set; }

    public int PendingAssignments { get; set; }

    public int InProgressAssignments { get; set; }

    public int OverdueAssignments { get; set; }

    public OnboardingSummaryDto Onboarding { get; set; } = new();
}

public class CreateUserRequest
{
    [Required(ErrorMessage = "First name is required.")]
    [StringLength(80, MinimumLength = 2, ErrorMessage = "First name must contain between 2 and 80 characters.")]
    public string FirstName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Last name is required.")]
    [StringLength(80, MinimumLength = 2, ErrorMessage = "Last name must contain between 2 and 80 characters.")]
    public string LastName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Email is required.")]
    [EmailAddress(ErrorMessage = "Email format is invalid.")]
    [MaxLength(190)]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Password is required.")]
    [StrongPassword]
    public string Password { get; set; } = string.Empty;

    [Phone(ErrorMessage = "Phone format is invalid.")]
    [MaxLength(30)]
    public string? Phone { get; set; }

    [Required(ErrorMessage = "Role is required.")]
    public UserRole? Role { get; set; }

    public int? DepartmentId { get; set; }

    public int? ManagerId { get; set; }
}

public class UpdateUserRequest
{
    [Required(ErrorMessage = "First name is required.")]
    [StringLength(80, MinimumLength = 2, ErrorMessage = "First name must contain between 2 and 80 characters.")]
    public string FirstName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Last name is required.")]
    [StringLength(80, MinimumLength = 2, ErrorMessage = "Last name must contain between 2 and 80 characters.")]
    public string LastName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Email is required.")]
    [EmailAddress(ErrorMessage = "Email format is invalid.")]
    [MaxLength(190)]
    public string Email { get; set; } = string.Empty;

    [Phone(ErrorMessage = "Phone format is invalid.")]
    [MaxLength(30)]
    public string? Phone { get; set; }

    [Required(ErrorMessage = "Role is required.")]
    public UserRole? Role { get; set; }

    public int? DepartmentId { get; set; }

    public int? ManagerId { get; set; }
}

public class UpdateUserStatusRequest
{
    public bool IsActive { get; set; }
}

public class ResetUserPasswordRequest
{
    [Required(ErrorMessage = "New password is required.")]
    [StrongPassword]
    public string NewPassword { get; set; } = string.Empty;
}

public class UserQuery : PaginationQuery
{
    [StringLength(100)]
    public string? Search { get; set; }

    public UserRole? Role { get; set; }

    public int? DepartmentId { get; set; }

    public bool? IsActive { get; set; }
}