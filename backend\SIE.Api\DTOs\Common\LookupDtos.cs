using System.ComponentModel.DataAnnotations;

namespace SIE.Api.DTOs.Common;

public class DepartmentOptionDto
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;
}

public class UserOptionDto
{
    public int Id { get; set; }

    public string FullName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public int? DepartmentId { get; set; }

    public string? DepartmentName { get; set; }
}

public class ManagerOptionDto
{
    public int Id { get; set; }

    public string FullName { get; set; } = string.Empty;

    public int? DepartmentId { get; set; }

    public string? DepartmentName { get; set; }
}

public class OnboardingSummaryDto
{
    public int Total { get; set; }

    public int Completed { get; set; }

    public int InProgress { get; set; }

    public int Pending { get; set; }

    public int Percentage { get; set; }

    public string State { get; set; } = "NotStarted";
}