using Microsoft.EntityFrameworkCore;
using SIE.Api.Data;
using SIE.Api.DTOs.Common;
using SIE.Api.DTOs.Team;
using SIE.Api.DTOs.Users;
using SIE.Api.Interfaces;
using SIE.Api.Models.Enums;
using SIE.Api.Security;

namespace SIE.Api.Services;

public class TeamService : ITeamService
{
    private readonly AppDbContext _db;
    private readonly IAccessScopeService _accessScope;
    private readonly ICurrentUserService _currentUser;
    private readonly IUserService _userService;

    public TeamService(
        AppDbContext db,
        IAccessScopeService accessScope,
        ICurrentUserService currentUser,
        IUserService userService)
    {
        _db = db;
        _accessScope = accessScope;
        _currentUser = currentUser;
        _userService = userService;
    }

    public async Task<PagedResult<TeamMemberDto>> GetTeamAsync(
        TeamQuery query,
        CancellationToken cancellationToken = default)
    {
        var managerId = _currentUser.RequiredUserId;
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var totalActiveSteps = await _db.OnboardingSteps.CountAsync(s => s.IsActive, cancellationToken);

        var teamQuery = _db.Users
            .AsNoTracking()
            .Where(u => u.ManagerId == managerId && u.Role == UserRole.Employee);

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = $"%{query.Search.Trim()}%";
            teamQuery = teamQuery.Where(u =>
                EF.Functions.Like(u.FirstName, term) ||
                EF.Functions.Like(u.LastName, term) ||
                EF.Functions.Like(u.Email, term));
        }

        if (query.IsActive.HasValue)
        {
            teamQuery = teamQuery.Where(u => u.IsActive == query.IsActive.Value);
        }

        var totalCount = await teamQuery.CountAsync(cancellationToken);

        var items = await teamQuery
            .OrderBy(u => u.LastName)
            .ThenBy(u => u.FirstName)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(u => new TeamMemberDto
            {
                Id = u.Id,
                FullName = u.FirstName + " " + u.LastName,
                Email = u.Email,
                Phone = u.Phone,
                DepartmentId = u.DepartmentId,
                DepartmentName = u.Department != null ? u.Department.Name : null,
                IsActive = u.IsActive,
                CreatedAt = u.CreatedAt,
                LastLoginAt = u.LastLoginAt,
                TotalTasks = u.TaskAssignments.Count,
                CompletedTasks = u.TaskAssignments.Count(a => a.Status == ProgressStatus.Completed),
                PendingTasks = u.TaskAssignments.Count(a => a.Status == ProgressStatus.Pending),
                InProgressTasks = u.TaskAssignments.Count(a => a.Status == ProgressStatus.InProgress),
                OverdueTasks = u.TaskAssignments.Count(a =>
                    a.Status != ProgressStatus.Completed && a.DueDate < today),
                IntegrationTotal = totalActiveSteps,
                IntegrationCompleted = u.OnboardingItems.Count(o =>
                    o.OnboardingStep.IsActive && o.Status == ProgressStatus.Completed),
                IntegrationInProgress = u.OnboardingItems.Count(o =>
                    o.OnboardingStep.IsActive && o.Status == ProgressStatus.InProgress)
            })
            .ToListAsync(cancellationToken);

        foreach (var item in items)
        {
            ApplyIntegrationFields(item);
        }

        return new PagedResult<TeamMemberDto>
        {
            Items = items,
            Page = query.Page,
            PageSize = query.PageSize,
            TotalCount = totalCount
        };
    }

    public async Task<IReadOnlyList<UserOptionDto>> GetOptionsAsync(CancellationToken cancellationToken = default)
    {
        var managerId = _currentUser.RequiredUserId;

        return await _db.Users
            .AsNoTracking()
            .Where(u => u.ManagerId == managerId && u.Role == UserRole.Employee && u.IsActive)
            .OrderBy(u => u.LastName)
            .ThenBy(u => u.FirstName)
            .Select(u => new UserOptionDto
            {
                Id = u.Id,
                FullName = u.FirstName + " " + u.LastName,
                Email = u.Email,
                DepartmentId = u.DepartmentId,
                DepartmentName = u.Department != null ? u.Department.Name : null
            })
            .ToListAsync(cancellationToken);
    }

    public async Task<UserDetailsDto> GetMemberAsync(int employeeId, CancellationToken cancellationToken = default)
    {
        await _accessScope.EnsureCanManageEmployeeAsync(employeeId, cancellationToken);
        return await _userService.GetUserAsync(employeeId, cancellationToken);
    }

    private static void ApplyIntegrationFields(TeamMemberDto item)
    {
        item.IntegrationPercentage = item.IntegrationTotal <= 0
            ? 0
            : (int)Math.Round(item.IntegrationCompleted * 100d / item.IntegrationTotal, MidpointRounding.AwayFromZero);

        item.IntegrationState =
            item.IntegrationTotal <= 0 ? nameof(IntegrationState.NotStarted) :
            item.IntegrationCompleted >= item.IntegrationTotal ? nameof(IntegrationState.Completed) :
            item.IntegrationCompleted > 0 || item.IntegrationInProgress > 0 ? nameof(IntegrationState.InProgress) :
            nameof(IntegrationState.NotStarted);
    }
}