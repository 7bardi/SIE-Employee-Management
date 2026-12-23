using System.ComponentModel.DataAnnotations;
using SIE.Api.DTOs.Common;

namespace SIE.Api.DTOs.Departments;

public class DepartmentDto
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string? Description { get; set; }

    public DateTime CreatedAt { get; set; }

    public int EmployeeCount { get; set; }

    public int ManagerCount { get; set; }
}

public class DepartmentEmployeeDto
{
    public int Id { get; set; }

    public string FullName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string Role { get; set; } = string.Empty;

    public bool IsActive { get; set; }
}

public class DepartmentDetailsDto
{
    public DepartmentDto Department { get; set; } = new();

    public IReadOnlyList<DepartmentEmployeeDto> Employees { get; set; } = Array.Empty<DepartmentEmployeeDto>();
}

public class CreateDepartmentRequest
{
    [Required(ErrorMessage = "Department name is required.")]
    [StringLength(100, MinimumLength = 2, ErrorMessage = "Department name must contain between 2 and 100 characters.")]
    public string Name { get; set; } = string.Empty;

    [StringLength(500, ErrorMessage = "Description cannot exceed 500 characters.")]
    public string? Description { get; set; }
}

public class UpdateDepartmentRequest
{
    [Required(ErrorMessage = "Department name is required.")]
    [StringLength(100, MinimumLength = 2, ErrorMessage = "Department name must contain between 2 and 100 characters.")]
    public string Name { get; set; } = string.Empty;

    [StringLength(500, ErrorMessage = "Description cannot exceed 500 characters.")]
    public string? Description { get; set; }
}

public class DepartmentQuery : PaginationQuery
{
    [StringLength(100)]
    public string? Search { get; set; }
}