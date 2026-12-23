using Microsoft.EntityFrameworkCore;
using SIE.Api.Common;
using SIE.Api.Data;
using SIE.Api.DTOs.Common;
using SIE.Api.DTOs.Departments;
using SIE.Api.Interfaces;
using SIE.Api.Models.Entities;
using SIE.Api.Models.Enums;

namespace SIE.Api.Services;

public class DepartmentService : IDepartmentService
{
    private readonly AppDbContext _db;

    public DepartmentService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<PagedResult<DepartmentDto>> GetDepartmentsAsync(
        DepartmentQuery query,
        CancellationToken cancellationToken = default)
    {
        var departmentsQuery = _db.Departments.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = $"%{query.Search.Trim()}%";
            departmentsQuery = departmentsQuery.Where(d =>
                EF.Functions.Like(d.Name, term) ||
                (d.Description != null && EF.Functions.Like(d.Description, term)));
        }

        var totalCount = await departmentsQuery.CountAsync(cancellationToken);

        var items = await departmentsQuery
            .OrderBy(d => d.Name)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(d => new DepartmentDto
            {
                Id = d.Id,
                Name = d.Name,
                Description = d.Description,
                CreatedAt = d.CreatedAt,
                EmployeeCount = d.Users.Count(u => u.Role == UserRole.Employee && u.IsActive),
                ManagerCount = d.Users.Count(u => u.Role == UserRole.Manager && u.IsActive)
            })
            .ToListAsync(cancellationToken);

        return new PagedResult<DepartmentDto>
        {
            Items = items,
            Page = query.Page,
            PageSize = query.PageSize,
            TotalCount = totalCount
        };
    }

    public async Task<DepartmentDetailsDto> GetDepartmentAsync(
        int departmentId,
        CancellationToken cancellationToken = default)
    {
        var department = await _db.Departments
            .AsNoTracking()
            .SingleOrDefaultAsync(d => d.Id == departmentId, cancellationToken);

        if (department is null)
        {
            throw new ApiException(
                StatusCodes.Status404NotFound,
                ErrorCodes.NotFound,
                "Department not found.");
        }

        var employees = await _db.Users
            .AsNoTracking()
            .Where(u => u.DepartmentId == departmentId)
            .OrderBy(u => u.LastName)
            .ThenBy(u => u.FirstName)
            .Select(u => new DepartmentEmployeeDto
            {
                Id = u.Id,
                FullName = u.FirstName + " " + u.LastName,
                Email = u.Email,
                Role = u.Role.ToString(),
                IsActive = u.IsActive
            })
            .ToListAsync(cancellationToken);

        return new DepartmentDetailsDto
        {
            Department = new DepartmentDto
            {
                Id = department.Id,
                Name = department.Name,
                Description = department.Description,
                CreatedAt = department.CreatedAt,
                EmployeeCount = employees.Count(e => e.Role == nameof(UserRole.Employee) && e.IsActive),
                ManagerCount = employees.Count(e => e.Role == nameof(UserRole.Manager) && e.IsActive)
            },
            Employees = employees
        };
    }

    public async Task<DepartmentDto> CreateDepartmentAsync(
        CreateDepartmentRequest request,
        CancellationToken cancellationToken = default)
    {
        var name = request.Name.Trim();

        if (await _db.Departments.AnyAsync(d => d.Name == name, cancellationToken))
        {
            throw new ApiException(
                StatusCodes.Status409Conflict,
                ErrorCodes.DepartmentNameExists,
                "A department with this name already exists.");
        }

        var department = new Department
        {
            Name = name,
            Description = NormalizeOptional(request.Description),
            CreatedAt = DateTime.UtcNow
        };

        _db.Departments.Add(department);
        await _db.SaveChangesAsync(cancellationToken);

        return ToDto(department, 0, 0);
    }

    public async Task<DepartmentDto> UpdateDepartmentAsync(
        int departmentId,
        UpdateDepartmentRequest request,
        CancellationToken cancellationToken = default)
    {
        var department = await _db.Departments.SingleOrDefaultAsync(d => d.Id == departmentId, cancellationToken);
        if (department is null)
        {
            throw new ApiException(
                StatusCodes.Status404NotFound,
                ErrorCodes.NotFound,
                "Department not found.");
        }

        var name = request.Name.Trim();
        var duplicate = await _db.Departments.AnyAsync(
            d => d.Id != departmentId && d.Name == name,
            cancellationToken);

        if (duplicate)
        {
            throw new ApiException(
                StatusCodes.Status409Conflict,
                ErrorCodes.DepartmentNameExists,
                "A department with this name already exists.");
        }

        department.Name = name;
        department.Description = NormalizeOptional(request.Description);
        await _db.SaveChangesAsync(cancellationToken);

        var employeeCount = await _db.Users.CountAsync(
            u => u.DepartmentId == departmentId && u.Role == UserRole.Employee && u.IsActive,
            cancellationToken);
        var managerCount = await _db.Users.CountAsync(
            u => u.DepartmentId == departmentId && u.Role == UserRole.Manager && u.IsActive,
            cancellationToken);

        return ToDto(department, employeeCount, managerCount);
    }

    public async Task DeleteDepartmentAsync(int departmentId, CancellationToken cancellationToken = default)
    {
        var department = await _db.Departments.SingleOrDefaultAsync(d => d.Id == departmentId, cancellationToken);
        if (department is null)
        {
            throw new ApiException(
                StatusCodes.Status404NotFound,
                ErrorCodes.NotFound,
                "Department not found.");
        }

        var hasUsers = await _db.Users.AnyAsync(u => u.DepartmentId == departmentId, cancellationToken);
        if (hasUsers)
        {
            throw new ApiException(
                StatusCodes.Status409Conflict,
                ErrorCodes.DepartmentNotEmpty,
                "This department still contains users. Reassign them before deleting it.");
        }

        _db.Departments.Remove(department);
        await _db.SaveChangesAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<DepartmentOptionDto>> GetLookupAsync(CancellationToken cancellationToken = default)
    {
        return await _db.Departments
            .AsNoTracking()
            .OrderBy(d => d.Name)
            .Select(d => new DepartmentOptionDto
            {
                Id = d.Id,
                Name = d.Name
            })
            .ToListAsync(cancellationToken);
    }

    private static DepartmentDto ToDto(Department department, int employeeCount, int managerCount) => new()
    {
        Id = department.Id,
        Name = department.Name,
        Description = department.Description,
        CreatedAt = department.CreatedAt,
        EmployeeCount = employeeCount,
        ManagerCount = managerCount
    };

    private static string? NormalizeOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}