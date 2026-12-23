namespace SIE.Api.Models.Entities;

/// <summary>
/// Global onboarding step template.
/// </summary>
public class OnboardingStep
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public int SortOrder { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<EmployeeOnboarding> EmployeeOnboardings { get; set; } = new List<EmployeeOnboarding>();
}