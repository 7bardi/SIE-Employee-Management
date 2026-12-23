using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SIE.Api.Common;
using SIE.Api.Data;
using SIE.Api.DTOs.Common;
using SIE.Api.DTOs.Users;
using SIE.Api.Interfaces;
using SIE.Api.Mappings;
using SIE.Api.Models.Entities;
using SIE.Api.Models.Enums;
using SIE.Api.Security;

namespace SIE.Api.Services;

public class UserService : IUserService
{
    private readonly AppDbContext _db;
    private readonly IPasswordHasher<User> _passwordHasher;
    private readonly ICurrentUserService _currentUser;
    private readonly IOnboardingService _onboardingService;

    public UserService(
        AppDbContext db,
        IPasswordHasher<User> passwordHasher,
        ICurrentUserService currentUser,
        IOnboardingService onboardingService)
    {
        _db = db;
        _passwordHasher = passwordHasher;
        _currentUser = currentUser;
        _onboardingService = onboardingService;
    }

    public async Task<PagedResult<UserListItemDto>> GetUsersAsync(
        UserQuery query,
        CancellationToken cancellationToken = default)
    {
        var usersQuery = _db.Users
            .AsNoTracking()
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = $"%{query.Search.Trim()}%";
            usersQuery = usersQuery.Where(u =>
                EF.Functions.Like(u.FirstName, term) ||
                EF.Functions.Like(u.LastName, term) ||
                EF.Functions.Like(u.Email, term) ||
                (u.Phone != null && EF.Functions.Like(u.Phone, term)));
        }

        if (query.Role.HasValue)
        {
            usersQuery = usersQuery.Where(u => u.Role == query.Role.Value);
        }

        if (query.DepartmentId.HasValue)
        {
            usersQuery = usersQuery.Where(u => u.DepartmentId == query.DepartmentId.Value);
        }

        if (query.IsActive.HasValue)
        {
            usersQuery = usersQuery.Where(u => u.IsActive == query.IsActive.Value);
        }

        var totalCount = await usersQuery.CountAsync(cancellationToken);
        var totalActiveSteps = await _db.OnboardingSteps.CountAsync(s => s.IsActive, cancellationToken);

        var items = await usersQuery
            .OrderBy(u => u.LastName)
            .ThenBy(u => u.FirstName)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(u => new UserListItemDto
            {
                Id = u.Id,
                FirstName = u.FirstName,
                LastName = u.LastName,
                FullName = u.FirstName + " " + u.LastName,
                Email = u.Email,
                Phone = u.Phone,
                Role = u.Role.ToString(),
                DepartmentId = u.DepartmentId,
                DepartmentName = u.Department != null ? u.Department.Name : null,
                ManagerId = u.ManagerId,
                ManagerName = u.Manager != null ? u.Manager.FirstName + " " + u.Manager.LastName : null,
                IsActive = u.IsActive,
                CreatedAt = u.CreatedAt,
                LastLoginAt = u.LastLoginAt,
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

        return new PagedResult<UserListItemDto>
        {
            Items = items,
            Page = query.Page,
            PageSize = query.PageSize,
            TotalCount = totalCount
        };
    }

    public async Task<UserDetailsDto> GetUserAsync(int userId, CancellationToken cancellationToken = default)
    {
        var user = await _db.Users
            .AsNoTracking()
            .Include(u => u.Department)
            .Include(u => u.Manager)
            .SingleOrDefaultAsync(u => u.Id == userId, cancellationToken);

        if (user is null)
        {
            throw new ApiException(
                StatusCodes.Status404NotFound,
                ErrorCodes.NotFound,
                "User not found.");
        }

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var assignments = _db.EmployeeTasks.AsNoTracking().Where(a => a.EmployeeId == userId);

        return new UserDetailsDto
        {
            Profile = user.ToProfileDto(),
            DirectReportsCount = await _db.Users.CountAsync(u => u.ManagerId == userId, cancellationToken),
            TotalAssignments = await assignments.CountAsync(cancellationToken),
            CompletedAssignments = await assignments.CountAsync(a => a.Status == ProgressStatus.Completed, cancellationToken),
            PendingAssignments = await assignments.CountAsync(a => a.Status == ProgressStatus.Pending, cancellationToken),
            InProgressAssignments = await assignments.CountAsync(a => a.Status == ProgressStatus.InProgress, cancellationToken),
            OverdueAssignments = await assignments.CountAsync(
                a => a.Status != ProgressStatus.Completed && a.DueDate < today,
                cancellationToken),
            Onboarding = await _onboardingService.GetSummaryAsync(userId, cancellationToken)
        };
    }

    public async Task<UserDetailsDto> CreateUserAsync(
        CreateUserRequest request,
        CancellationToken cancellationToken = default)
    {
        var role = request.Role!.Value;
        var email = NormalizeEmail(request.Email);

        await EnsureEmailAvailableAsync(email, null, cancellationToken);
        await ValidateRoleConfigurationAsync(role, request.DepartmentId, request.ManagerId, null, cancellationToken);

        var user = new User
        {
            FirstName = request.FirstName.Trim(),
            LastName = request.LastName.Trim(),
            Email = email,
            Phone = NormalizeOptional(request.Phone),
            Role = role,
            DepartmentId = request.DepartmentId,
            ManagerId = request.ManagerId,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        user.PasswordHash = _passwordHasher.HashPassword(user, request.Password);

        _db.Users.Add(user);
        await _db.SaveChangesAsync(cancellationToken);

        if (role == UserRole.Employee)
        {
            await _onboardingService.EnsureInitializedAsync(
                user.Id,
                user.ManagerId ?? _currentUser.RequiredUserId,
                cancellationToken);
        }

        return await GetUserAsync(user.Id, cancellationToken);
    }

    public async Task<UserDetailsDto> UpdateUserAsync(
        int userId,
        UpdateUserRequest request,
        CancellationToken cancellationToken = default)
    {
        var user = await _db.Users.SingleOrDefaultAsync(u => u.Id == userId, cancellationToken);
        if (user is null)
        {
            throw new ApiException(
                StatusCodes.Status404NotFound,
                ErrorCodes.NotFound,
                "User not found.");
        }

        var role = request.Role!.Value;
        var email = NormalizeEmail(request.Email);

        await EnsureEmailAvailableAsync(email, userId, cancellationToken);
        await ValidateRoleConfigurationAsync(role, request.DepartmentId, request.ManagerId, userId, cancellationToken);

        if (user.Role == UserRole.Admin && role != UserRole.Admin && user.IsActive)
        {
            await EnsureNotLastActiveAdminAsync(userId, cancellationToken);
        }

        var roleChangedToEmployee = user.Role != UserRole.Employee && role == UserRole.Employee;

        user.FirstName = request.FirstName.Trim();
        user.LastName = request.LastName.Trim();
        user.Email = email;
        user.Phone = NormalizeOptional(request.Phone);
        user.Role = role;
        user.DepartmentId = request.DepartmentId;
        user.ManagerId = request.ManagerId;
        user.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(cancellationToken);

        if (role == UserRole.Employee && roleChangedToEmployee)
        {
            await _onboardingService.EnsureInitializedAsync(
                user.Id,
                user.ManagerId ?? _currentUser.RequiredUserId,
                cancellationToken);
        }

        return await GetUserAsync(user.Id, cancellationToken);
    }

    public async Task UpdateStatusAsync(
        int userId,
        UpdateUserStatusRequest request,
        CancellationToken cancellationToken = default)
    {
        var user = await _db.Users.SingleOrDefaultAsync(u => u.Id == userId, cancellationToken);
        if (user is null)
        {
            throw new ApiException(
                StatusCodes.Status404NotFound,
                ErrorCodes.NotFound,
                "User not found.");
        }

        if (!request.IsActive)
        {
            if (userId == _currentUser.RequiredUserId)
            {
                throw new ApiException(
                    StatusCodes.Status400BadRequest,
                    ErrorCodes.CannotDeactivateSelf,
                    "You cannot deactivate your own account.");
            }

            if (user.Role == UserRole.Admin)
            {
                await EnsureNotLastActiveAdminAsync(userId, cancellationToken);
            }

            if (user.Role == UserRole.Manager)
            {
                var activeReports = await _db.Users.AnyAsync(
                    u => u.ManagerId == userId && u.Role == UserRole.Employee && u.IsActive,
                    cancellationToken);

                if (activeReports)
                {
                    throw new ApiException(
                        StatusCodes.Status409Conflict,
                        ErrorCodes.ManagerHasActiveReports,
                        "Reassign the manager's active team members before deactivating this account.");
                }
            }
        }

        user.IsActive = request.IsActive;
        user.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(cancellationToken);
    }

    public async Task DeleteUserAsync(int userId, CancellationToken cancellationToken = default)
    {
        var user = await _db.Users.SingleOrDefaultAsync(u => u.Id == userId, cancellationToken);
        if (user is null)
        {
            throw new ApiException(
                StatusCodes.Status404NotFound,
                ErrorCodes.NotFound,
                "User not found.");
        }

        if (userId == _currentUser.RequiredUserId)
        {
            throw new ApiException(
                StatusCodes.Status400BadRequest,
                ErrorCodes.CannotDeleteSelf,
                "You cannot delete your own account.");
        }

        if (user.Role == UserRole.Admin && user.IsActive)
        {
            await EnsureNotLastActiveAdminAsync(userId, cancellationToken);
        }

        var hasReferences =
            await _db.Users.AnyAsync(u => u.ManagerId == userId, cancellationToken) ||
            await _db.Tasks.AnyAsync(t => t.CreatedById == userId, cancellationToken) ||
            await _db.EmployeeTasks.AnyAsync(a => a.EmployeeId == userId || a.AssignedById == userId, cancellationToken) ||
            await _db.EmployeeOnboarding.AnyAsync(o => o.AssignedById == userId, cancellationToken);

        if (hasReferences)
        {
            throw new ApiException(
                StatusCodes.Status409Conflict,
                ErrorCodes.UserReferenced,
                "This account is referenced by tasks, onboarding records or team members. Deactivate it instead.");
        }

        _db.Users.Remove(user);
        await _db.SaveChangesAsync(cancellationToken);
    }

    public async Task ResetPasswordAsync(
        int userId,
        ResetUserPasswordRequest request,
        CancellationToken cancellationToken = default)
    {
        var user = await _db.Users.SingleOrDefaultAsync(u => u.Id == userId, cancellationToken);
        if (user is null)
        {
            throw new ApiException(
                StatusCodes.Status404NotFound,
                ErrorCodes.NotFound,
                "User not found.");
        }

        user.PasswordHash = _passwordHasher.HashPassword(user, request.NewPassword);
        user.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<ManagerOptionDto>> GetManagersAsync(CancellationToken cancellationToken = default)
    {
        return await _db.Users
            .AsNoTracking()
            .Where(u => u.Role == UserRole.Manager && u.IsActive)
            .OrderBy(u => u.LastName)
            .ThenBy(u => u.FirstName)
            .Select(u => new ManagerOptionDto
            {
                Id = u.Id,
                FullName = u.FirstName + " " + u.LastName,
                DepartmentId = u.DepartmentId,
                DepartmentName = u.Department != null ? u.Department.Name : null
            })
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<UserOptionDto>> GetEmployeeOptionsAsync(
        int? departmentId,
        CancellationToken cancellationToken = default)
    {
        var query = _db.Users
            .AsNoTracking()
            .Where(u => u.Role == UserRole.Employee && u.IsActive);

        if (departmentId.HasValue)
        {
            query = query.Where(u => u.DepartmentId == departmentId.Value);
        }

        return await query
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

    private async Task ValidateRoleConfigurationAsync(
        UserRole role,
        int? departmentId,
        int? managerId,
        int? currentUserId,
        CancellationToken cancellationToken)
    {
        if (role == UserRole.Admin)
        {
            if (departmentId.HasValue || managerId.HasValue)
            {
                throw new ApiException(
                    StatusCodes.Status400BadRequest,
                    ErrorCodes.InvalidRoleConfiguration,
                    "Administrator accounts cannot be assigned to a department or a manager.");
            }

            return;
        }

        if (!departmentId.HasValue)
        {
            throw new ApiException(
                StatusCodes.Status400BadRequest,
                ErrorCodes.DepartmentRequired,
                "A department is required for managers and employees.");
        }

        var departmentExists = await _db.Departments
            .AnyAsync(d => d.Id == departmentId.Value, cancellationToken);

        if (!departmentExists)
        {
            throw new ApiException(
                StatusCodes.Status400BadRequest,
                ErrorCodes.NotFound,
                "The selected department does not exist.");
        }

        if (role == UserRole.Employee && !managerId.HasValue)
        {
            throw new ApiException(
                StatusCodes.Status400BadRequest,
                ErrorCodes.ManagerRequired,
                "A manager is required for employee accounts.");
        }

        if (!managerId.HasValue)
        {
            return;
        }

        if (currentUserId.HasValue && managerId.Value == currentUserId.Value)
        {
            throw new ApiException(
                StatusCodes.Status400BadRequest,
                ErrorCodes.InvalidManager,
                "A user cannot be their own manager.");
        }

        var manager = await _db.Users
            .AsNoTracking()
            .Where(u => u.Id == managerId.Value)
            .Select(u => new { u.Role, u.IsActive })
            .SingleOrDefaultAsync(cancellationToken);

        if (manager is null || manager.Role != UserRole.Manager || !manager.IsActive)
        {
            throw new ApiException(
                StatusCodes.Status400BadRequest,
                ErrorCodes.InvalidManager,
                "The selected manager is not an active manager.");
        }
    }

    private async Task EnsureEmailAvailableAsync(
        string email,
        int? excludeUserId,
        CancellationToken cancellationToken)
    {
        var exists = await _db.Users.AnyAsync(
            u => u.Email == email && (!excludeUserId.HasValue || u.Id != excludeUserId.Value),
            cancellationToken);

        if (exists)
        {
            throw new ApiException(
                StatusCodes.Status409Conflict,
                ErrorCodes.EmailAlreadyExists,
                "An account with this email address already exists.");
        }
    }

    private async Task EnsureNotLastActiveAdminAsync(int userId, CancellationToken cancellationToken)
    {
        var activeAdmins = await _db.Users.CountAsync(
            u => u.Role == UserRole.Admin && u.IsActive && u.Id != userId,
            cancellationToken);

        if (activeAdmins == 0)
        {
            throw new ApiException(
                StatusCodes.Status409Conflict,
                ErrorCodes.LastActiveAdmin,
                "The last active administrator cannot be deactivated, deleted or demoted.");
        }
    }

    private static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();

    private static string? NormalizeOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static void ApplyIntegrationFields(UserListItemDto item)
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