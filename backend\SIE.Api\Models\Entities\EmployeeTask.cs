using SIE.Api.Models.Enums;

namespace SIE.Api.Models.Entities;

/// <summary>
/// One independent task assignment for one employee.
/// Multiple employees assigned the same task each receive their own row.
/// </summary>
public class EmployeeTask
{
    public int Id { get; set; }

    public int TaskId { get; set; }

    public TaskItem Task { get; set; } = null!;

    public int EmployeeId { get; set; }

    public User Employee { get; set; } = null!;

    public int AssignedById { get; set; }

    public User AssignedBy { get; set; } = null!;

    public ProgressStatus Status { get; set; } = ProgressStatus.Pending;

    public DateOnly DueDate { get; set; }

    public DateTime AssignedAt { get; set; } = DateTime.UtcNow;

    public DateTime? CompletedAt { get; set; }

    public DateTime? UpdatedAt { get; set; }
}