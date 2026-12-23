using SIE.Api.Models.Enums;

namespace SIE.Api.Models.Entities;

public class User
{
    public int Id { get; set; }

    public string FirstName { get; set; } = string.Empty;

    public string LastName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string PasswordHash { get; set; } = string.Empty;

    public string? Phone { get; set; }

    public UserRole Role { get; set; }

    public int? DepartmentId { get; set; }

    public Department? Department { get; set; }

    public int? ManagerId { get; set; }

    public User? Manager { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    public DateTime? LastLoginAt { get; set; }

    public ICollection<User> DirectReports { get; set; } = new List<User>();

    public ICollection<TaskItem> CreatedTasks { get; set; } = new List<TaskItem>();

    public ICollection<EmployeeTask> TaskAssignments { get; set; } = new List<EmployeeTask>();

    public ICollection<EmployeeTask> TaskAssignmentsMade { get; set; } = new List<EmployeeTask>();

    public ICollection<EmployeeOnboarding> OnboardingItems { get; set; } = new List<EmployeeOnboarding>();

    public ICollection<EmployeeOnboarding> OnboardingAssignmentsMade { get; set; } = new List<EmployeeOnboarding>();

    public string FullName => $"{FirstName} {LastName}".Trim();
}