using System.ComponentModel.DataAnnotations;
using SIE.Api.DTOs.Common;

namespace SIE.Api.DTOs.Team;

public class TeamMemberDto
{
    public int Id { get; set; }

    public string FullName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string? Phone { get; set; }

    public int? DepartmentId { get; set; }

    public string? DepartmentName { get; set; }

    public bool IsActive { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? LastLoginAt { get; set; }

    public int TotalTasks { get; set; }

    public int CompletedTasks { get; set; }

    public int PendingTasks { get; set; }

    public int InProgressTasks { get; set; }

    public int OverdueTasks { get; set; }

    public int IntegrationTotal { get; set; }

    public int IntegrationCompleted { get; set; }

    public int IntegrationInProgress { get; set; }

    public int IntegrationPercentage { get; set; }

    public string IntegrationState { get; set; } = "NotStarted";
}

public class TeamQuery : PaginationQuery
{
    [StringLength(100)]
    public string? Search { get; set; }

    public bool? IsActive { get; set; }
}

[executed on device: DESKTOP-TD8JMQT (865db633-f4e4-46e9-802f-9f8111e52dd4)]