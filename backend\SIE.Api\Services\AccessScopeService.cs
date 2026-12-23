using Microsoft.EntityFrameworkCore;
using SIE.Api.Common;
using SIE.Api.Data;
using SIE.Api.Models.Entities;
using SIE.Api.Models.Enums;
using SIE.Api.Security;

namespace SIE.Api.Services;

public interface IAccessScopeService
{
    int UserId { get; }

    bool IsAdmin { get; }

    bool IsManager { get; }

    Task<bool> IsDirectReportAsync(int employeeId, CancellationToken cancellationToken = default);

    Task<bool> CanManageEmployeeAsync(int employeeId, CancellationToken cancellationToken = default);

    Task EnsureCanManageEmployeeAsync(int employeeId, CancellationToken cancellationToken = default);

    IQueryable<User> ApplyEmployeeScope(IQueryable<User> query);

    Task<List<int>> GetActiveDirectReportIdsAsync(CancellationToken cancellationToken = default);
}

public class AccessScopeService : IAccessScopeService
{
    private readonly AppDbContext _db;
    private readonly ICurrentUserService _currentUser;

    public AccessScopeService(AppDbContext db, ICurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public int UserId => _currentUser.RequiredUserId;

    public bool IsAdmin => _currentUser.IsAdmin;

    public bool IsManager => _currentUser.IsInRole("Manager");

    public async Task<bool> IsDirectReportAsync(int employeeId, CancellationToken cancellationToken = default)
    {
        if (!IsManager)
        {
            return false;
        }

        return await _db.Users.AnyAsync(
            u => u.Id == employeeId && u.ManagerId == UserId && u.Role == UserRole.Employee,
            cancellationToken);
    }

    public async Task<bool> CanManageEmployeeAsync(int employeeId, CancellationToken cancellationToken = default)
    {
        if (IsAdmin)
        {
            return await _db.Users.AnyAsync(u => u.Id == employeeId && u.Role == UserRole.Employee, cancellationToken);
        }

        return await IsDirectReportAsync(employeeId, cancellationToken);
    }

    public async Task EnsureCanManageEmployeeAsync(int employeeId, CancellationToken cancellationToken = default)
    {
        if (!await CanManageEmployeeAsync(employeeId, cancellationToken))
        {
            throw new ApiException(
                StatusCodes.Status403Forbidden,
                ErrorCodes.OutOfScope,
                "You are not allowed to manage this employee.");
        }
    }

    public IQueryable<User> ApplyEmployeeScope(IQueryable<User> query)
    {
        if (IsAdmin)
        {
            return query;
        }

        if (IsManager)
        {
            return query.Where(u => u.ManagerId == UserId && u.Role == UserRole.Employee);
        }

        return query.Where(u => u.Id == UserId);
    }

    public async Task<List<int>> GetActiveDirectReportIdsAsync(CancellationToken cancellationToken = default)
    {
        return await _db.Users
            .AsNoTracking()
            .Where(u => u.ManagerId == UserId && u.Role == UserRole.Employee && u.IsActive)
            .Select(u => u.Id)
            .ToListAsync(cancellationToken);
    }
}