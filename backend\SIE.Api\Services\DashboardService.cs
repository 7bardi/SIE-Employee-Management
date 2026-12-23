using Microsoft.EntityFrameworkCore;
using SIE.Api.Data;
using SIE.Api.DTOs.Common;
using SIE.Api.DTOs.Dashboard;
using SIE.Api.Interfaces;
using SIE.Api.Models.Enums;
using SIE.Api.Security;

namespace SIE.Api.Services;

public class DashboardService : IDashboardService
{
    private readonly AppDbContext _db;
    private readonly ICurrentUserService _currentUser;
    private readonly IOnboardingService _onboardingService;

    public DashboardService(
        AppDbContext db,
        ICurrentUserService currentUser,
        IOnboardingService onboardingService)
    {
        _db = db;
        _currentUser = currentUser;
        _onboardingService = onboardingService;
    }

    public async Task<AdminDashboardDto> GetAdminDashboardAsync(CancellationToken cancellationToken = default)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var nextWeek = today.AddDays(7);
        var activeSteps = await _db.OnboardingSteps.CountAsync(s => s.IsActive, cancellationToken);
        var assignments = _db.EmployeeTasks.AsNoTracking();

        var totalEmployees = await _db.Users.CountAsync(
            u => u.Role == UserRole.Employee && u.IsActive,
            cancellationToken);
        var taskCounts = await GetTaskCountsAsync(assignments, today, cancellationToken);

        var employeeProgress = await _db.Users
            .AsNoTracking()
            .Where(u => u.Role == UserRole.Employee && u.IsActive)
            .Select(u => u.OnboardingItems.Count(o =>
                o.OnboardingStep.IsActive && o.Status == ProgressStatus.Completed))
            .ToListAsync(cancellationToken);

        var onboarding = BuildOnboardingStats(employeeProgress, activeSteps, totalEmployees);

        var departments = await _db.Departments
            .AsNoTracking()
            .OrderBy(d => d.Name)
            .Select(d => new DepartmentStatDto
            {
                Id = d.Id,
                Name = d.Name,
                EmployeeCount = d.Users.Count(u => u.Role == UserRole.Employee && u.IsActive),
                ManagerCount = d.Users.Count(u => u.Role == UserRole.Manager && u.IsActive)
            })
            .ToListAsync(cancellationToken);

        var upcomingDeadlines = await assignments
            .Where(a => a.Status != ProgressStatus.Completed &&
                        !a.Task.IsArchived &&
                        a.DueDate >= today &&
                        a.DueDate <= nextWeek)
            .OrderBy(a => a.DueDate)
            .ThenBy(a => a.Task.Priority)
            .Take(6)
            .Select(a => new DashboardDeadlineDto
            {
                AssignmentId = a.Id,
                TaskId = a.TaskId,
                Title = a.Task.Title,
                EmployeeName = a.Employee.FirstName + " " + a.Employee.LastName,
                Priority = a.Task.Priority.ToString(),
                Status = a.Status.ToString(),
                DueDate = a.DueDate,
                IsOverdue = a.DueDate < today
            })
            .ToListAsync(cancellationToken);

        var recentEmployees = await _db.Users
            .AsNoTracking()
            .Where(u => u.Role == UserRole.Employee && u.IsActive)
            .OrderByDescending(u => u.CreatedAt)
            .Take(5)
            .Select(u => new RecentEmployeeDto
            {
                Id = u.Id,
                FullName = u.FirstName + " " + u.LastName,
                Email = u.Email,
                DepartmentName = u.Department != null ? u.Department.Name : null,
                CreatedAt = u.CreatedAt
            })
            .ToListAsync(cancellationToken);

        return new AdminDashboardDto
        {
            TotalEmployees = totalEmployees,
            TotalManagers = await _db.Users.CountAsync(
                u => u.Role == UserRole.Manager && u.IsActive,
                cancellationToken),
            TotalDepartments = await _db.Departments.CountAsync(cancellationToken),
            TotalTasks = await _db.Tasks.CountAsync(t => !t.IsArchived, cancellationToken),
            TotalAssignments = taskCounts.Total,
            TaskCounts = taskCounts,
            Onboarding = onboarding,
            Departments = departments,
            UpcomingDeadlines = upcomingDeadlines,
            RecentEmployees = recentEmployees
        };
    }

    public async Task<ManagerDashboardDto> GetManagerDashboardAsync(CancellationToken cancellationToken = default)
    {
        var managerId = _currentUser.RequiredUserId;
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var nextWeek = today.AddDays(7);
        var activeSteps = await _db.OnboardingSteps.CountAsync(s => s.IsActive, cancellationToken);

        var assignments = _db.EmployeeTasks
            .AsNoTracking()
            .Where(a => a.Employee.ManagerId == managerId);

        var teamCount = await _db.Users.CountAsync(
            u => u.ManagerId == managerId && u.Role == UserRole.Employee && u.IsActive,
            cancellationToken);

        var taskCounts = await GetTaskCountsAsync(assignments, today, cancellationToken);

        var members = await _db.Users
            .AsNoTracking()
            .Where(u => u.ManagerId == managerId && u.Role == UserRole.Employee && u.IsActive)
            .Select(u => new
            {
                u.Id,
                Name = u.FirstName + " " + u.LastName,
                CompletedOnboarding = u.OnboardingItems.Count(o =>
                    o.OnboardingStep.IsActive && o.Status == ProgressStatus.Completed),
                InProgressOnboarding = u.OnboardingItems.Count(o =>
                    o.OnboardingStep.IsActive && o.Status == ProgressStatus.InProgress),
                CompletedTasks = u.TaskAssignments.Count(a => a.Status == ProgressStatus.Completed),
                PendingTasks = u.TaskAssignments.Count(a => a.Status == ProgressStatus.Pending),
                OverdueTasks = u.TaskAssignments.Count(a =>
                    a.Status != ProgressStatus.Completed && a.DueDate < today)
            })
            .ToListAsync(cancellationToken);

        var teamProgress = members
            .Select(m =>
            {
                var percentage = activeSteps <= 0
                    ? 0
                    : (int)Math.Round(m.CompletedOnboarding * 100d / activeSteps, MidpointRounding.AwayFromZero);

                var state =
                    activeSteps <= 0 ? nameof(IntegrationState.NotStarted) :
                    m.CompletedOnboarding >= activeSteps ? nameof(IntegrationState.Completed) :
                    m.CompletedOnboarding > 0 || m.InProgressOnboarding > 0 ? nameof(IntegrationState.InProgress) :
                    nameof(IntegrationState.NotStarted);

                return new TeamProgressItemDto
                {
                    Id = m.Id,
                    FullName = m.Name,
                    IntegrationPercentage = percentage,
                    IntegrationState = state,
                    CompletedTasks = m.CompletedTasks,
                    PendingTasks = m.PendingTasks,
                    OverdueTasks = m.OverdueTasks
                };
            })
            .OrderByDescending(m => m.OverdueTasks)
            .ThenBy(m => m.IntegrationPercentage)
            .ToList();

        var onboarding = BuildOnboardingStats(
            members.Select(m => m.CompletedOnboarding).ToList(),
            activeSteps,
            members.Count);

        var upcomingDeadlines = await assignments
            .Where(a => a.Status != ProgressStatus.Completed &&
                        !a.Task.IsArchived &&
                        a.DueDate >= today &&
                        a.DueDate <= nextWeek)
            .OrderBy(a => a.DueDate)
            .ThenBy(a => a.Task.Priority)
            .Take(6)
            .Select(a => new DashboardDeadlineDto
            {
                AssignmentId = a.Id,
                TaskId = a.TaskId,
                Title = a.Task.Title,
                EmployeeName = a.Employee.FirstName + " " + a.Employee.LastName,
                Priority = a.Task.Priority.ToString(),
                Status = a.Status.ToString(),
                DueDate = a.DueDate,
                IsOverdue = a.DueDate < today
            })
            .ToListAsync(cancellationToken);

        return new ManagerDashboardDto
        {
            TeamCount = teamCount,
            TaskCounts = taskCounts,
            Onboarding = onboarding,
            TeamProgress = teamProgress,
            UpcomingDeadlines = upcomingDeadlines
        };
    }

    public async Task<EmployeeDashboardDto> GetEmployeeDashboardAsync(CancellationToken cancellationToken = default)
    {
        var employeeId = _currentUser.RequiredUserId;
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var assignments = _db.EmployeeTasks
            .AsNoTracking()
            .Where(a => a.EmployeeId == employeeId);

        var taskCounts = await GetTaskCountsAsync(assignments, today, cancellationToken);
        var onboarding = await _onboardingService.GetSummaryAsync(employeeId, cancellationToken);

        var upcomingTasks = await assignments
            .Where(a => a.Status != ProgressStatus.Completed && !a.Task.IsArchived)
            .OrderBy(a => a.DueDate)
            .ThenBy(a => a.Task.Priority)
            .Take(5)
            .Select(a => new MyDashboardTaskDto
            {
                AssignmentId = a.Id,
                TaskId = a.TaskId,
                Title = a.Task.Title,
                Priority = a.Task.Priority.ToString(),
                Status = a.Status.ToString(),
                DueDate = a.DueDate,
                IsOverdue = a.DueDate < today
            })
            .ToListAsync(cancellationToken);

        var recentCompleted = await assignments
            .Where(a => a.Status == ProgressStatus.Completed)
            .OrderByDescending(a => a.CompletedAt)
            .Take(5)
            .Select(a => new MyDashboardTaskDto
            {
                AssignmentId = a.Id,
                TaskId = a.TaskId,
                Title = a.Task.Title,
                Priority = a.Task.Priority.ToString(),
                Status = a.Status.ToString(),
                DueDate = a.DueDate,
                IsOverdue = false
            })
            .ToListAsync(cancellationToken);

        return new EmployeeDashboardDto
        {
            TaskCounts = taskCounts,
            Onboarding = onboarding,
            UpcomingTasks = upcomingTasks,
            RecentCompleted = recentCompleted
        };
    }

    private static async Task<DashboardTaskCountsDto> GetTaskCountsAsync(
        IQueryable<Models.Entities.EmployeeTask> assignments,
        DateOnly today,
        CancellationToken cancellationToken)
    {
        return new DashboardTaskCountsDto
        {
            Total = await assignments.CountAsync(cancellationToken),
            Completed = await assignments.CountAsync(a => a.Status == ProgressStatus.Completed, cancellationToken),
            InProgress = await assignments.CountAsync(a => a.Status == ProgressStatus.InProgress, cancellationToken),
            Pending = await assignments.CountAsync(a => a.Status == ProgressStatus.Pending, cancellationToken),
            Overdue = await assignments.CountAsync(
                a => a.Status != ProgressStatus.Completed && a.DueDate < today,
                cancellationToken)
        };
    }

    private static DashboardOnboardingStatsDto BuildOnboardingStats(
        IReadOnlyCollection<int> completedCounts,
        int totalSteps,
        int totalEmployees)
    {
        if (totalEmployees <= 0 || totalSteps <= 0)
        {
            return new DashboardOnboardingStatsDto
            {
                TotalEmployees = totalEmployees,
                NotStarted = totalEmployees
            };
        }

        var completedEmployees = completedCounts.Count(c => c >= totalSteps);
        var notStarted = completedCounts.Count(c => c <= 0);
        var inProgress = totalEmployees - completedEmployees - notStarted;
        var average = totalEmployees <= 0
            ? 0
            : (int)Math.Round(completedCounts.Sum() * 100d / (totalEmployees * totalSteps), MidpointRounding.AwayFromZero);

        return new DashboardOnboardingStatsDto
        {
            TotalEmployees = totalEmployees,
            Completed = completedEmployees,
            InProgress = Math.Max(0, inProgress),
            NotStarted = notStarted,
            AveragePercentage = Math.Clamp(average, 0, 100)
        };
    }
}

[executed on device: DESKTOP-TD8JMQT (865db633-f4e4-46e9-802f-9f8111e52dd4)]