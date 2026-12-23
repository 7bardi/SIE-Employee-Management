using SIE.Api.Models.Enums;

namespace SIE.Api.Models.Entities;

/// <summary>
/// One onboarding checklist item for one employee.
/// </summary>
public class EmployeeOnboarding
{
    public int Id { get; set; }

    public int EmployeeId { get; set; }

    public User Employee { get; set; } = null!;

    public int OnboardingStepId { get; set; }

    public OnboardingStep OnboardingStep { get; set; } = null!;

    public int AssignedById { get; set; }

    public User AssignedBy { get; set; } = null!;

    public ProgressStatus Status { get; set; } = ProgressStatus.Pending;

    public DateTime AssignedAt { get; set; } = DateTime.UtcNow;

    public DateTime? CompletedAt { get; set; }

    public DateTime? UpdatedAt { get; set; }
}

[executed on device: DESKTOP-TD8JMQT (865db633-f4e4-46e9-802f-9f8111e52dd4)]