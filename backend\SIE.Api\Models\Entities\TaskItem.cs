using SIE.Api.Models.Enums;

namespace SIE.Api.Models.Entities;

/// <summary>
/// A task definition created by a manager or an administrator.
/// Named TaskItem to avoid confusion with System.Threading.Tasks.Task.
/// </summary>
public class TaskItem
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public TaskPriority Priority { get; set; } = TaskPriority.Medium;

    public int CreatedById { get; set; }

    public User CreatedBy { get; set; } = null!;

    public bool IsArchived { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    public ICollection<EmployeeTask> Assignments { get; set; } = new List<EmployeeTask>();
}