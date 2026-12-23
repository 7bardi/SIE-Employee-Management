using System.ComponentModel.DataAnnotations;
using SIE.Api.DTOs.Common;
using SIE.Api.Models.Enums;

namespace SIE.Api.DTOs.Tasks;

public class TaskListItemDto
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Priority { get; set; } = string.Empty;

    public int CreatedById { get; set; }

    public string CreatedByName { get; set; } = string.Empty;

    public bool IsArchived { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public int AssignmentCount { get; set; }

    public int CompletedCount { get; set; }

    public int InProgressCount { get; set; }

    public int PendingCount { get; set; }

    public int OverdueCount { get; set; }
}

public class TaskAssignmentDto
{
    public int Id { get; set; }

    public int TaskId { get; set; }

    public int EmployeeId { get; set; }

    public string EmployeeName { get; set; } = string.Empty;

    public string EmployeeEmail { get; set; } = string.Empty;

    public int AssignedById { get; set; }

    public string AssignedByName { get; set; } = string.Empty;

    public string Status { get; set; } = string.Empty;

    public DateOnly DueDate { get; set; }

    public DateTime AssignedAt { get; set; }

    public DateTime? CompletedAt { get; set; }

    public bool IsOverdue { get; set; }
}

public class TaskDetailsDto
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public string Priority { get; set; } = string.Empty;

    public int CreatedById { get; set; }

    public string CreatedByName { get; set; } = string.Empty;

    public bool IsArchived { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public bool CanEdit { get; set; }

    public bool CanAssign { get; set; }

    public int AssignmentCount { get; set; }

    public int CompletedCount { get; set; }

    public int InProgressCount { get; set; }

    public int PendingCount { get; set; }

    public int OverdueCount { get; set; }

    public IReadOnlyList<TaskAssignmentDto> Assignments { get; set; } = Array.Empty<TaskAssignmentDto>();
}

public class CreateTaskAssignmentRequest
{
    [Range(1, int.MaxValue, ErrorMessage = "Employee is required.")]
    public int EmployeeId { get; set; }

    public DateOnly DueDate { get; set; }
}

public class CreateTaskRequest
{
    [Required(ErrorMessage = "Title is required.")]
    [StringLength(200, MinimumLength = 3, ErrorMessage = "Title must contain between 3 and 200 characters.")]
    public string Title { get; set; } = string.Empty;

    [Required(ErrorMessage = "Description is required.")]
    [StringLength(2000, MinimumLength = 5, ErrorMessage = "Description must contain between 5 and 2000 characters.")]
    public string Description { get; set; } = string.Empty;

    [Required(ErrorMessage = "Priority is required.")]
    public TaskPriority? Priority { get; set; }

    [Required(ErrorMessage = "At least one employee must be assigned.")]
    [MinLength(1, ErrorMessage = "At least one employee must be assigned.")]
    public List<CreateTaskAssignmentRequest> Assignments { get; set; } = new();
}

public class UpdateTaskRequest
{
    [Required(ErrorMessage = "Title is required.")]
    [StringLength(200, MinimumLength = 3, ErrorMessage = "Title must contain between 3 and 200 characters.")]
    public string Title { get; set; } = string.Empty;

    [Required(ErrorMessage = "Description is required.")]
    [StringLength(2000, MinimumLength = 5, ErrorMessage = "Description must contain between 5 and 2000 characters.")]
    public string Description { get; set; } = string.Empty;

    [Required(ErrorMessage = "Priority is required.")]
    public TaskPriority? Priority { get; set; }
}

public class AssignTaskRequest
{
    [Required(ErrorMessage = "At least one employee must be assigned.")]
    [MinLength(1, ErrorMessage = "At least one employee must be assigned.")]
    public List<CreateTaskAssignmentRequest> Assignments { get; set; } = new();
}

public class UpdateAssignmentRequest
{
    public DateOnly? DueDate { get; set; }

    public ProgressStatus? Status { get; set; }
}

public class TaskQuery : PaginationQuery
{
    [StringLength(150)]
    public string? Search { get; set; }

    public TaskPriority? Priority { get; set; }

    public ProgressStatus? Status { get; set; }

    public int? EmployeeId { get; set; }

    public bool IncludeArchived { get; set; }

    public bool? Overdue { get; set; }
}

public class MyTaskQuery : PaginationQuery
{
    [StringLength(150)]
    public string? Search { get; set; }

    public ProgressStatus? Status { get; set; }

    public bool? Overdue { get; set; }
}

public class MyTaskDto
{
    public int AssignmentId { get; set; }

    public int TaskId { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public string Priority { get; set; } = string.Empty;

    public string Status { get; set; } = string.Empty;

    public DateOnly DueDate { get; set; }

    public DateTime AssignedAt { get; set; }

    public DateTime? CompletedAt { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public string AssignedByName { get; set; } = string.Empty;

    public bool IsOverdue { get; set; }
}

public class UpdateMyTaskStatusRequest
{
    [Required(ErrorMessage = "Status is required.")]
    public ProgressStatus? Status { get; set; }
}