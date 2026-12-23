using SIE.Api.DTOs.Common;

namespace SIE.Api.DTOs.Dashboard;

public class DashboardTaskCountsDto
{
    public int Total { get; set; }

    public int Completed { get; set; }

    public int InProgress { get; set; }

    public int Pending { get; set; }

    public int Overdue { get; set; }
}

public class DashboardOnboardingStatsDto
{
    public int TotalEmployees { get; set; }

    public int Completed { get; set; }

    public int InProgress { get; set; }

    public int NotStarted { get; set; }

    public int AveragePercentage { get; set; }
}

public class DepartmentStatDto
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public int EmployeeCount { get; set; }

    public int ManagerCount { get; set; }
}

public class DashboardDeadlineDto
{
    public int AssignmentId { get; set; }

    public int TaskId { get; set; }

    public string Title { get; set; } = string.Empty;

    public string EmployeeName { get; set; } = string.Empty;

    public string Priority { get; set; } = string.Empty;

    public string Status { get; set; } = string.Empty;

    public DateOnly DueDate { get; set; }

    public bool IsOverdue { get; set; }
}

public class RecentEmployeeDto
{
    public int Id { get; set; }

    public string FullName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string? DepartmentName { get; set; }

    public DateTime CreatedAt { get; set; }
}

public class AdminDashboardDto
{
    public int TotalEmployees { get; set; }

    public int TotalManagers { get; set; }

    public int TotalDepartments { get; set; }

    public int TotalTasks { get; set; }

    public int TotalAssignments { get; set; }

    public DashboardTaskCountsDto TaskCounts { get; set; } = new();

    public DashboardOnboardingStatsDto Onboarding { get; set; } = new();

    public IReadOnlyList<DepartmentStatDto> Departments { get; set; } = Array.Empty<DepartmentStatDto>();

    public IReadOnlyList<DashboardDeadlineDto> UpcomingDeadlines { get; set; } = Array.Empty<DashboardDeadlineDto>();

    public IReadOnlyList<RecentEmployeeDto> RecentEmployees { get; set; } = Array.Empty<RecentEmployeeDto>();
}

public class TeamProgressItemDto
{
    public int Id { get; set; }

    public string FullName { get; set; } = string.Empty;

    public int IntegrationPercentage { get; set; }

    public string IntegrationState { get; set; } = "NotStarted";

    public int CompletedTasks { get; set; }

    public int PendingTasks { get; set; }

    public int OverdueTasks { get; set; }
}

public class ManagerDashboardDto
{
    public int TeamCount { get; set; }

    public DashboardTaskCountsDto TaskCounts { get; set; } = new();

    public DashboardOnboardingStatsDto Onboarding { get; set; } = new();

    public IReadOnlyList<TeamProgressItemDto> TeamProgress { get; set; } = Array.Empty<TeamProgressItemDto>();

    public IReadOnlyList<DashboardDeadlineDto> UpcomingDeadlines { get; set; } = Array.Empty<DashboardDeadlineDto>();
}

public class MyDashboardTaskDto
{
    public int AssignmentId { get; set; }

    public int TaskId { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Priority { get; set; } = string.Empty;

    public string Status { get; set; } = string.Empty;

    public DateOnly DueDate { get; set; }

    public bool IsOverdue { get; set; }
}

public class EmployeeDashboardDto
{
    public DashboardTaskCountsDto TaskCounts { get; set; } = new();

    public OnboardingSummaryDto Onboarding { get; set; } = new();

    public IReadOnlyList<MyDashboardTaskDto> UpcomingTasks { get; set; } = Array.Empty<MyDashboardTaskDto>();

    public IReadOnlyList<MyDashboardTaskDto> RecentCompleted { get; set; } = Array.Empty<MyDashboardTaskDto>();
}