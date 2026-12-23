using Microsoft.EntityFrameworkCore;
using SIE.Api.Common;
using SIE.Api.Data;
using SIE.Api.DTOs.Common;
using SIE.Api.DTOs.Onboarding;
using SIE.Api.Interfaces;
using SIE.Api.Models.Entities;
using SIE.Api.Models.Enums;
using SIE.Api.Security;

namespace SIE.Api.Services;

public class OnboardingService : IOnboardingService
{
    private readonly AppDbContext _db;
    private readonly IAccessScopeService _accessScope;
    private readonly ICurrentUserService _currentUser;
    private readonly ILogger<OnboardingService> _logger;

    public OnboardingService(
        AppDbContext db,
        IAccessScopeService accessScope,
        ICurrentUserService currentUser,
        ILogger<OnboardingService> logger)
    {
        _db = db;
        _accessScope = accessScope;
        _currentUser = currentUser;
        _logger = logger;
    }

    public async Task<IReadOnlyList<OnboardingStepDto>> GetStepsAsync(
        bool includeInactive,
        CancellationToken cancellationToken = default)
    {
        var query = _db.OnboardingSteps.AsNoTracking().AsQueryable();

        if (!includeInactive)
        {
            query = query.Where(s => s.IsActive);
        }

        return await query
            .OrderBy(s => s.SortOrder)
            .ThenBy(s => s.Title)
            .Select(s => new OnboardingStepDto
            {
                Id = s.Id,
                Title = s.Title,
                Description = s.Description,
                SortOrder = s.SortOrder,
                IsActive = s.IsActive,
                CreatedAt = s.CreatedAt
            })
            .ToListAsync(cancellationToken);
    }

    public async Task<OnboardingStepDto> CreateStepAsync(
        CreateOnboardingStepRequest request,
        CancellationToken cancellationToken = default)
    {
        var title = request.Title.Trim();

        if (await _db.OnboardingSteps.AnyAsync(s => s.Title == title, cancellationToken))
        {
            throw new ApiException(
                StatusCodes.Status409Conflict,
                ErrorCodes.OnboardingStepExists,
                "An onboarding step with this title already exists.");
        }

        var step = new OnboardingStep
        {
            Title = title,
            Description = request.Description.Trim(),
            SortOrder = request.SortOrder,
            IsActive = request.IsActive,
            CreatedAt = DateTime.UtcNow
        };

        _db.OnboardingSteps.Add(step);
        await _db.SaveChangesAsync(cancellationToken);

        return ToDto(step);
    }

    public async Task<OnboardingStepDto> UpdateStepAsync(
        int stepId,
        UpdateOnboardingStepRequest request,
        CancellationToken cancellationToken = default)
    {
        var step = await _db.OnboardingSteps.SingleOrDefaultAsync(s => s.Id == stepId, cancellationToken);
        if (step is null)
        {
            throw new ApiException(
                StatusCodes.Status404NotFound,
                ErrorCodes.NotFound,
                "Onboarding step not found.");
        }

        var title = request.Title.Trim();
        var duplicate = await _db.OnboardingSteps.AnyAsync(
            s => s.Id != stepId && s.Title == title,
            cancellationToken);

        if (duplicate)
        {
            throw new ApiException(
                StatusCodes.Status409Conflict,
                ErrorCodes.OnboardingStepExists,
                "An onboarding step with this title already exists.");
        }

        step.Title = title;
        step.Description = request.Description.Trim();
        step.SortOrder = request.SortOrder;
        step.IsActive = request.IsActive;

        await _db.SaveChangesAsync(cancellationToken);
        return ToDto(step);
    }

    public async Task DeleteStepAsync(int stepId, CancellationToken cancellationToken = default)
    {
        var step = await _db.OnboardingSteps.SingleOrDefaultAsync(s => s.Id == stepId, cancellationToken);
        if (step is null)
        {
            throw new ApiException(
                StatusCodes.Status404NotFound,
                ErrorCodes.NotFound,
                "Onboarding step not found.");
        }

        var inUse = await _db.EmployeeOnboarding.AnyAsync(o => o.OnboardingStepId == stepId, cancellationToken);
        if (inUse)
        {
            throw new ApiException(
                StatusCodes.Status409Conflict,
                ErrorCodes.OnboardingStepInUse,
                "This step is already part of employee onboarding records. Deactivate it instead.");
        }

        _db.OnboardingSteps.Remove(step);
        await _db.SaveChangesAsync(cancellationToken);
    }

    public async Task<EmployeeOnboardingDto> GetEmployeeOnboardingAsync(
        int employeeId,
        CancellationToken cancellationToken = default)
    {
        await _accessScope.EnsureCanManageEmployeeAsync(employeeId, cancellationToken);
        await EnsureInitializedAsync(employeeId, _accessScope.UserId, cancellationToken);
        return await BuildDtoAsync(employeeId, cancellationToken);
    }

    public async Task<EmployeeOnboardingDto> GetMyOnboardingAsync(CancellationToken cancellationToken = default)
    {
        var employeeId = _currentUser.RequiredUserId;
        var managerId = await _db.Users
            .Where(u => u.Id == employeeId)
            .Select(u => u.ManagerId)
            .SingleOrDefaultAsync(cancellationToken);

        await EnsureInitializedAsync(employeeId, managerId ?? employeeId, cancellationToken);
        return await BuildDtoAsync(employeeId, cancellationToken);
    }

    public async Task<EmployeeOnboardingDto> UpdateRecordStatusAsync(
        int recordId,
        ProgressStatus status,
        CancellationToken cancellationToken = default)
    {
        var record = await _db.EmployeeOnboarding
            .Include(o => o.OnboardingStep)
            .SingleOrDefaultAsync(o => o.Id == recordId, cancellationToken);

        if (record is null)
        {
            throw new ApiException(
                StatusCodes.Status404NotFound,
                ErrorCodes.NotFound,
                "Onboarding record not found.");
        }

        await _accessScope.EnsureCanManageEmployeeAsync(record.EmployeeId, cancellationToken);

        if (!record.OnboardingStep.IsActive)
        {
            throw new ApiException(
                StatusCodes.Status409Conflict,
                ErrorCodes.OnboardingStepInUse,
                "This onboarding step is inactive and can no longer be updated.");
        }

        record.Status = status;
        record.CompletedAt = status == ProgressStatus.Completed ? DateTime.UtcNow : null;
        record.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(cancellationToken);
        return await BuildDtoAsync(record.EmployeeId, cancellationToken);
    }

    public async Task<EmployeeOnboardingDto> SyncEmployeeAsync(
        int employeeId,
        CancellationToken cancellationToken = default)
    {
        await _accessScope.EnsureCanManageEmployeeAsync(employeeId, cancellationToken);
        await EnsureInitializedAsync(employeeId, _accessScope.UserId, cancellationToken);
        return await BuildDtoAsync(employeeId, cancellationToken);
    }

    public async Task<OnboardingSummaryDto> GetSummaryAsync(
        int employeeId,
        CancellationToken cancellationToken = default)
    {
        var total = await _db.OnboardingSteps.CountAsync(s => s.IsActive, cancellationToken);

        var counts = await _db.EmployeeOnboarding
            .AsNoTracking()
            .Where(o => o.EmployeeId == employeeId && o.OnboardingStep.IsActive)
            .GroupBy(_ => 1)
            .Select(g => new
            {
                Completed = g.Count(o => o.Status == ProgressStatus.Completed),
                InProgress = g.Count(o => o.Status == ProgressStatus.InProgress)
            })
            .SingleOrDefaultAsync(cancellationToken);

        var completed = counts?.Completed ?? 0;
        var inProgress = counts?.InProgress ?? 0;

        return CreateSummary(total, completed, inProgress);
    }

    public async Task EnsureInitializedAsync(
        int employeeId,
        int assignedById,
        CancellationToken cancellationToken = default)
    {
        var employeeExists = await _db.Users
            .AnyAsync(u => u.Id == employeeId && u.Role == UserRole.Employee, cancellationToken);

        if (!employeeExists)
        {
            throw new ApiException(
                StatusCodes.Status404NotFound,
                ErrorCodes.NotFound,
                "Employee not found.");
        }

        var activeStepIds = await _db.OnboardingSteps
            .Where(s => s.IsActive)
            .Select(s => s.Id)
            .ToListAsync(cancellationToken);

        var existingStepIds = await _db.EmployeeOnboarding
            .Where(o => o.EmployeeId == employeeId)
            .Select(o => o.OnboardingStepId)
            .ToListAsync(cancellationToken);

        var missingStepIds = activeStepIds.Except(existingStepIds).ToList();
        if (missingStepIds.Count == 0)
        {
            return;
        }

        var now = DateTime.UtcNow;
        _db.EmployeeOnboarding.AddRange(missingStepIds.Select(stepId => new EmployeeOnboarding
        {
            EmployeeId = employeeId,
            OnboardingStepId = stepId,
            AssignedById = assignedById,
            Status = ProgressStatus.Pending,
            AssignedAt = now
        }));

        await _db.SaveChangesAsync(cancellationToken);
        _logger.LogInformation(
            "Initialized {Count} onboarding step(s) for employee {EmployeeId}.",
            missingStepIds.Count,
            employeeId);
    }

    private async Task<EmployeeOnboardingDto> BuildDtoAsync(
        int employeeId,
        CancellationToken cancellationToken)
    {
        var employee = await _db.Users
            .AsNoTracking()
            .Where(u => u.Id == employeeId)
            .Select(u => new { u.Id, u.FirstName, u.LastName })
            .SingleOrDefaultAsync(cancellationToken);

        if (employee is null)
        {
            throw new ApiException(
                StatusCodes.Status404NotFound,
                ErrorCodes.NotFound,
                "Employee not found.");
        }

        var items = await _db.EmployeeOnboarding
            .AsNoTracking()
            .Include(o => o.OnboardingStep)
            .Include(o => o.AssignedBy)
            .Where(o => o.EmployeeId == employeeId && o.OnboardingStep.IsActive)
            .OrderBy(o => o.OnboardingStep.SortOrder)
            .ThenBy(o => o.OnboardingStep.Title)
            .Select(o => new EmployeeOnboardingItemDto
            {
                Id = o.Id,
                OnboardingStepId = o.OnboardingStepId,
                Title = o.OnboardingStep.Title,
                Description = o.OnboardingStep.Description,
                SortOrder = o.OnboardingStep.SortOrder,
                Status = o.Status.ToString(),
                AssignedAt = o.AssignedAt,
                CompletedAt = o.CompletedAt,
                AssignedByName = o.AssignedBy.FirstName + " " + o.AssignedBy.LastName
            })
            .ToListAsync(cancellationToken);

        var completed = items.Count(i => i.Status == nameof(ProgressStatus.Completed));
        var inProgress = items.Count(i => i.Status == nameof(ProgressStatus.InProgress));

        return new EmployeeOnboardingDto
        {
            EmployeeId = employee.Id,
            EmployeeName = $"{employee.FirstName} {employee.LastName}".Trim(),
            Summary = CreateSummary(items.Count, completed, inProgress),
            Items = items
        };
    }

    private static OnboardingStepDto ToDto(OnboardingStep step) => new()
    {
        Id = step.Id,
        Title = step.Title,
        Description = step.Description,
        SortOrder = step.SortOrder,
        IsActive = step.IsActive,
        CreatedAt = step.CreatedAt
    };

    private static OnboardingSummaryDto CreateSummary(int total, int completed, int inProgress)
    {
        var pending = Math.Max(0, total - completed - inProgress);
        var percentage = total <= 0
            ? 0
            : (int)Math.Round(completed * 100d / total, MidpointRounding.AwayFromZero);

        var state =
            total <= 0 ? nameof(IntegrationState.NotStarted) :
            completed >= total ? nameof(IntegrationState.Completed) :
            completed > 0 || inProgress > 0 ? nameof(IntegrationState.InProgress) :
            nameof(IntegrationState.NotStarted);

        return new OnboardingSummaryDto
        {
            Total = total,
            Completed = completed,
            InProgress = inProgress,
            Pending = pending,
            Percentage = percentage,
            State = state
        };
    }
}