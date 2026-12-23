using System.ComponentModel.DataAnnotations;
using SIE.Api.DTOs.Common;
using SIE.Api.Models.Enums;

namespace SIE.Api.DTOs.Onboarding;

public class OnboardingStepDto
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public int SortOrder { get; set; }

    public bool IsActive { get; set; }

    public DateTime CreatedAt { get; set; }
}

public class CreateOnboardingStepRequest
{
    [Required(ErrorMessage = "Title is required.")]
    [StringLength(150, MinimumLength = 2, ErrorMessage = "Title must contain between 2 and 150 characters.")]
    public string Title { get; set; } = string.Empty;

    [Required(ErrorMessage = "Description is required.")]
    [StringLength(1000, MinimumLength = 5, ErrorMessage = "Description must contain between 5 and 1000 characters.")]
    public string Description { get; set; } = string.Empty;

    [Range(0, 9999, ErrorMessage = "Sort order must be between 0 and 9999.")]
    public int SortOrder { get; set; }

    public bool IsActive { get; set; } = true;
}

public class UpdateOnboardingStepRequest
{
    [Required(ErrorMessage = "Title is required.")]
    [StringLength(150, MinimumLength = 2, ErrorMessage = "Title must contain between 2 and 150 characters.")]
    public string Title { get; set; } = string.Empty;

    [Required(ErrorMessage = "Description is required.")]
    [StringLength(1000, MinimumLength = 5, ErrorMessage = "Description must contain between 5 and 1000 characters.")]
    public string Description { get; set; } = string.Empty;

    [Range(0, 9999, ErrorMessage = "Sort order must be between 0 and 9999.")]
    public int SortOrder { get; set; }

    public bool IsActive { get; set; } = true;
}

public class EmployeeOnboardingItemDto
{
    public int Id { get; set; }

    public int OnboardingStepId { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public int SortOrder { get; set; }

    public string Status { get; set; } = string.Empty;

    public DateTime AssignedAt { get; set; }

    public DateTime? CompletedAt { get; set; }

    public string? AssignedByName { get; set; }
}

public class EmployeeOnboardingDto
{
    public int EmployeeId { get; set; }

    public string EmployeeName { get; set; } = string.Empty;

    public OnboardingSummaryDto Summary { get; set; } = new();

    public IReadOnlyList<EmployeeOnboardingItemDto> Items { get; set; } = Array.Empty<EmployeeOnboardingItemDto>();
}

public class UpdateOnboardingStatusRequest
{
    [Required(ErrorMessage = "Status is required.")]
    public ProgressStatus Status { get; set; }
}