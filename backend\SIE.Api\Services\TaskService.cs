using Microsoft.EntityFrameworkCore;
using SIE.Api.Common;
using SIE.Api.Data;
using SIE.Api.DTOs.Common;
using SIE.Api.DTOs.Tasks;
using SIE.Api.Interfaces;
using SIE.Api.Models.Entities;
using SIE.Api.Models.Enums;
using SIE.Api.Security;

namespace SIE.Api.Services;

public class TaskService : ITaskService
{
    private readonly AppDbContext _db;
    private readonly IAccessScopeService _accessScope;
    private readonly ICurrentUserService _currentUser;

    public TaskService(AppDbContext db, IAccessScopeService accessScope, ICurrentUserService currentUser)
    {
        _db = db;
        _accessScope = accessScope;
        _currentUser = currentUser;
    }

    public async Task<PagedResult<TaskListItemDto>> GetTasksAsync(
        TaskQuery query,
        CancellationToken cancellationToken = default)
    {
        var isAdmin = _accessScope.IsAdmin;
        var managerId = isAdmin ? 0 : _currentUser.RequiredUserId;
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var tasksQuery = _db.Tasks.AsNoTracking().AsQueryable();

        if (!isAdmin)
        {
            tasksQuery = tasksQuery.Where(t => t.Assignments.Any(a => a.Employee.ManagerId == managerId));
        }

        if (!query.IncludeArchived)
        {
            tasksQuery = tasksQuery.Where(t => !t.IsArchived);
        }

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = $"%{query.Search.Trim()}%";
            tasksQuery = tasksQuery.Where(t =>
                EF.Functions.Like(t.Title, term) ||
                EF.Functions.Like(t.Description, term));
        }

        if (query.Priority.HasValue)
        {
            tasksQuery = tasksQuery.Where(t => t.Priority == query.Priority.Value);
        }

        if (query.Status.HasValue)
        {
            var status = query.Status.Value;
            tasksQuery = isAdmin
                ? tasksQuery.Where(t => t.Assignments.Any(a => a.Status == status))
                : tasksQuery.Where(t =>
                    t.Assignments.Any(a => a.Employee.ManagerId == managerId && a.Status == status));
        }

        if (query.EmployeeId.HasValue)
        {
            var employeeId = query.EmployeeId.Value;
            tasksQuery = isAdmin
                ? tasksQuery.Where(t => t.Assignments.Any(a => a.EmployeeId == employeeId))
                : tasksQuery.Where(t =>
                    t.Assignments.Any(a => a.EmployeeId == employeeId && a.Employee.ManagerId == managerId));
        }

        if (query.Overdue.HasValue)
        {
            tasksQuery = query.Overdue.Value
                ? tasksQuery.Where(t => t.Assignments.Any(a =>
                    (isAdmin || a.Employee.ManagerId == managerId) &&
                    a.Status != ProgressStatus.Completed &&
                    a.DueDate < today))
                : tasksQuery.Where(t => t.Assignments.Any(a =>
                    (isAdmin || a.Employee.ManagerId == managerId) &&
                    (a.Status == ProgressStatus.Completed || a.DueDate >= today)));
        }

        var totalCount = await tasksQuery.CountAsync(cancellationToken);

        var items = await tasksQuery
            .OrderByDescending(t => t.CreatedAt)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(t => new TaskListItemDto
            {
                Id = t.Id,
                Title = t.Title,
                Priority = t.Priority.ToString(),
                CreatedById = t.CreatedById,
                CreatedByName = t.CreatedBy.FirstName + " " + t.CreatedBy.LastName,
                IsArchived = t.IsArchived,
                CreatedAt = t.CreatedAt,
                UpdatedAt = t.UpdatedAt,
                AssignmentCount = t.Assignments.Count(a => isAdmin || a.Employee.ManagerId == managerId),
                CompletedCount = t.Assignments.Count(a =>
                    (isAdmin || a.Employee.ManagerId == managerId) &&
                    a.Status == ProgressStatus.Completed),
                InProgressCount = t.Assignments.Count(a =>
                    (isAdmin || a.Employee.ManagerId == managerId) &&
                    a.Status == ProgressStatus.InProgress),
                PendingCount = t.Assignments.Count(a =>
                    (isAdmin || a.Employee.ManagerId == managerId) &&
                    a.Status == ProgressStatus.Pending),
                OverdueCount = t.Assignments.Count(a =>
                    (isAdmin || a.Employee.ManagerId == managerId) &&
                    a.Status != ProgressStatus.Completed &&
                    a.DueDate < today)
            })
            .ToListAsync(cancellationToken);

        return new PagedResult<TaskListItemDto>
        {
            Items = items,
            Page = query.Page,
            PageSize = query.PageSize,
            TotalCount = totalCount
        };
    }

    public async Task<TaskDetailsDto> GetTaskAsync(int taskId, CancellationToken cancellationToken = default)
    {
        var task = await _db.Tasks
            .AsNoTracking()
            .Include(t => t.CreatedBy)
            .Include(t => t.Assignments)
                .ThenInclude(a => a.Employee)
            .Include(t => t.Assignments)
                .ThenInclude(a => a.AssignedBy)
            .SingleOrDefaultAsync(t => t.Id == taskId, cancellationToken);

        if (task is null)
        {
            throw NotFound("Task not found.");
        }

        var isAdmin = _accessScope.IsAdmin;
        var managerId = isAdmin ? 0 : _currentUser.RequiredUserId;

        var assignments = isAdmin
            ? task.Assignments.ToList()
            : task.Assignments.Where(a => a.Employee.ManagerId == managerId).ToList();

        if (!isAdmin && assignments.Count == 0)
        {
            throw NotFound("Task not found.");
        }

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var canEdit = !task.IsArchived && (isAdmin || task.CreatedById == managerId);

        return new TaskDetailsDto
        {
            Id = task.Id,
            Title = task.Title,
            Description = task.Description,
            Priority = task.Priority.ToString(),
            CreatedById = task.CreatedById,
            CreatedByName = $"{task.CreatedBy.FirstName} {task.CreatedBy.LastName}".Trim(),
            IsArchived = task.IsArchived,
            CreatedAt = task.CreatedAt,
            UpdatedAt = task.UpdatedAt,
            CanEdit = canEdit,
            CanAssign = canEdit,
            AssignmentCount = assignments.Count,
            CompletedCount = assignments.Count(a => a.Status == ProgressStatus.Completed),
            InProgressCount = assignments.Count(a => a.Status == ProgressStatus.InProgress),
            PendingCount = assignments.Count(a => a.Status == ProgressStatus.Pending),
            OverdueCount = assignments.Count(a => a.Status != ProgressStatus.Completed && a.DueDate < today),
            Assignments = assignments
                .OrderBy(a => a.DueDate)
                .ThenBy(a => a.Employee.LastName)
                .Select(a => ToAssignmentDto(a, today))
                .ToList()
        };
    }

    public async Task<TaskDetailsDto> CreateTaskAsync(
        CreateTaskRequest request,
        CancellationToken cancellationToken = default)
    {
        await ValidateAssignmentTargetsAsync(request.Assignments, cancellationToken);

        var now = DateTime.UtcNow;
        var task = new TaskItem
        {
            Title = request.Title.Trim(),
            Description = request.Description.Trim(),
            Priority = request.Priority!.Value,
            CreatedById = _currentUser.RequiredUserId,
            CreatedAt = now
        };

        foreach (var assignment in request.Assignments)
        {
            task.Assignments.Add(new EmployeeTask
            {
                EmployeeId = assignment.EmployeeId,
                AssignedById = _currentUser.RequiredUserId,
                Status = ProgressStatus.Pending,
                DueDate = assignment.DueDate,
                AssignedAt = now
            });
        }

        _db.Tasks.Add(task);
        await _db.SaveChangesAsync(cancellationToken);

        return await GetTaskAsync(task.Id, cancellationToken);
    }

    public async Task<TaskDetailsDto> UpdateTaskAsync(
        int taskId,
        UpdateTaskRequest request,
        CancellationToken cancellationToken = default)
    {
        var task = await LoadTaskForMutationAsync(taskId, cancellationToken);

        task.Title = request.Title.Trim();
        task.Description = request.Description.Trim();
        task.Priority = request.Priority!.Value;
        task.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(cancellationToken);
        return await GetTaskAsync(task.Id, cancellationToken);
    }

    public async Task ArchiveTaskAsync(int taskId, CancellationToken cancellationToken = default)
    {
        var task = await LoadTaskForMutationAsync(taskId, cancellationToken);
        task.IsArchived = true;
        task.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(cancellationToken);
    }

    public async Task<TaskDetailsDto> AssignEmployeesAsync(
        int taskId,
        AssignTaskRequest request,
        CancellationToken cancellationToken = default)
    {
        var task = await LoadTaskForMutationAsync(taskId, cancellationToken);
        await ValidateAssignmentTargetsAsync(request.Assignments, cancellationToken);

        var requestedEmployeeIds = request.Assignments.Select(a => a.EmployeeId).ToHashSet();
        var existingEmployeeIds = await _db.EmployeeTasks
            .Where(a => a.TaskId == taskId)
            .Select(a => a.EmployeeId)
            .ToListAsync(cancellationToken);

        if (existingEmployeeIds.Any(requestedEmployeeIds.Contains))
        {
            throw new ApiException(
                StatusCodes.Status409Conflict,
                ErrorCodes.DuplicateAssignment,
                "One or more selected employees are already assigned to this task.");
        }

        var now = DateTime.UtcNow;
        foreach (var assignment in request.Assignments)
        {
            _db.EmployeeTasks.Add(new EmployeeTask
            {
                TaskId = taskId,
                EmployeeId = assignment.EmployeeId,
                AssignedById = _currentUser.RequiredUserId,
                Status = ProgressStatus.Pending,
                DueDate = assignment.DueDate,
                AssignedAt = now
            });
        }

        await _db.SaveChangesAsync(cancellationToken);
        return await GetTaskAsync(taskId, cancellationToken);
    }

    public async Task<TaskAssignmentDto> UpdateAssignmentAsync(
        int assignmentId,
        UpdateAssignmentRequest request,
        CancellationToken cancellationToken = default)
    {
        if (!request.DueDate.HasValue && !request.Status.HasValue)
        {
            throw new ApiException(
                StatusCodes.Status400BadRequest,
                ErrorCodes.ValidationFailed,
                "At least one field must be provided.");
        }

        var assignment = await _db.EmployeeTasks
            .Include(a => a.Task)
            .Include(a => a.Employee)
            .Include(a => a.AssignedBy)
            .SingleOrDefaultAsync(a => a.Id == assignmentId, cancellationToken);

        if (assignment is null)
        {
            throw NotFound("Assignment not found.");
        }

        await EnsureAssignmentAccessAsync(assignment.EmployeeId, cancellationToken);

        if (assignment.Task.IsArchived)
        {
            throw new ApiException(
                StatusCodes.Status409Conflict,
                ErrorCodes.TaskArchived,
                "Archived tasks cannot be modified.");
        }

        if (request.DueDate.HasValue)
        {
            assignment.DueDate = request.DueDate.Value;
        }

        if (request.Status.HasValue)
        {
            assignment.Status = request.Status.Value;
            assignment.CompletedAt = request.Status.Value == ProgressStatus.Completed
                ? assignment.CompletedAt ?? DateTime.UtcNow
                : null;
        }

        assignment.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(cancellationToken);

        return ToAssignmentDto(assignment, DateOnly.FromDateTime(DateTime.UtcNow));
    }

    public async Task DeleteAssignmentAsync(int assignmentId, CancellationToken cancellationToken = default)
    {
        var assignment = await _db.EmployeeTasks
            .Include(a => a.Task)
            .SingleOrDefaultAsync(a => a.Id == assignmentId, cancellationToken);

        if (assignment is null)
        {
            throw NotFound("Assignment not found.");
        }

        await EnsureAssignmentAccessAsync(assignment.EmployeeId, cancellationToken);

        if (assignment.Task.IsArchived)
        {
            throw new ApiException(
                StatusCodes.Status409Conflict,
                ErrorCodes.TaskArchived,
                "Archived tasks cannot be modified.");
        }

        if (assignment.Status == ProgressStatus.Completed)
        {
            throw new ApiException(
                StatusCodes.Status409Conflict,
                ErrorCodes.AssignmentCompleted,
                "A completed assignment cannot be removed.");
        }

        _db.EmployeeTasks.Remove(assignment);
        await _db.SaveChangesAsync(cancellationToken);
    }

    public async Task<PagedResult<MyTaskDto>> GetMyTasksAsync(
        MyTaskQuery query,
        CancellationToken cancellationToken = default)
    {
        var employeeId = _currentUser.RequiredUserId;
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var assignmentsQuery = _db.EmployeeTasks
            .AsNoTracking()
            .Where(a => a.EmployeeId == employeeId);

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = $"%{query.Search.Trim()}%";
            assignmentsQuery = assignmentsQuery.Where(a =>
                EF.Functions.Like(a.Task.Title, term) ||
                EF.Functions.Like(a.Task.Description, term));
        }

        if (query.Status.HasValue)
        {
            assignmentsQuery = assignmentsQuery.Where(a => a.Status == query.Status.Value);
        }

        if (query.Overdue.HasValue)
        {
            assignmentsQuery = query.Overdue.Value
                ? assignmentsQuery.Where(a => a.Status != ProgressStatus.Completed && a.DueDate < today)
                : assignmentsQuery.Where(a => a.Status == ProgressStatus.Completed || a.DueDate >= today);
        }

        var totalCount = await assignmentsQuery.CountAsync(cancellationToken);

        var items = await assignmentsQuery
            .OrderBy(a => a.Status == ProgressStatus.Completed)
            .ThenBy(a => a.DueDate)
            .ThenByDescending(a => a.AssignedAt)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(a => new MyTaskDto
            {
                AssignmentId = a.Id,
                TaskId = a.TaskId,
                Title = a.Task.Title,
                Description = a.Task.Description,
                Priority = a.Task.Priority.ToString(),
                Status = a.Status.ToString(),
                DueDate = a.DueDate,
                AssignedAt = a.AssignedAt,
                CompletedAt = a.CompletedAt,
                UpdatedAt = a.UpdatedAt,
                AssignedByName = a.AssignedBy.FirstName + " " + a.AssignedBy.LastName,
                IsOverdue = a.Status != ProgressStatus.Completed && a.DueDate < today
            })
            .ToListAsync(cancellationToken);

        return new PagedResult<MyTaskDto>
        {
            Items = items,
            Page = query.Page,
            PageSize = query.PageSize,
            TotalCount = totalCount
        };
    }

    public async Task<MyTaskDto> GetMyTaskAsync(
        int assignmentId,
        CancellationToken cancellationToken = default)
    {
        var employeeId = _currentUser.RequiredUserId;
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var task = await _db.EmployeeTasks
            .AsNoTracking()
            .Where(a => a.Id == assignmentId && a.EmployeeId == employeeId)
            .Select(a => new MyTaskDto
            {
                AssignmentId = a.Id,
                TaskId = a.TaskId,
                Title = a.Task.Title,
                Description = a.Task.Description,
                Priority = a.Task.Priority.ToString(),
                Status = a.Status.ToString(),
                DueDate = a.DueDate,
                AssignedAt = a.AssignedAt,
                CompletedAt = a.CompletedAt,
                UpdatedAt = a.UpdatedAt,
                AssignedByName = a.AssignedBy.FirstName + " " + a.AssignedBy.LastName,
                IsOverdue = a.Status != ProgressStatus.Completed && a.DueDate < today
            })
            .SingleOrDefaultAsync(cancellationToken);

        if (task is null)
        {
            throw NotFound("Assignment not found.");
        }

        return task;
    }

    public async Task<MyTaskDto> UpdateMyTaskStatusAsync(
        int assignmentId,
        ProgressStatus status,
        CancellationToken cancellationToken = default)
    {
        var employeeId = _currentUser.RequiredUserId;

        // The employee id comes exclusively from the validated JWT. A client-supplied id is never used.
        var assignment = await _db.EmployeeTasks
            .Include(a => a.Task)
            .SingleOrDefaultAsync(
                a => a.Id == assignmentId && a.EmployeeId == employeeId,
                cancellationToken);

        if (assignment is null)
        {
            throw NotFound("Assignment not found.");
        }

        if (assignment.Task.IsArchived)
        {
            throw new ApiException(
                StatusCodes.Status409Conflict,
                ErrorCodes.TaskArchived,
                "Archived tasks can no longer be updated.");
        }

        assignment.Status = status;
        assignment.CompletedAt = status == ProgressStatus.Completed ? DateTime.UtcNow : null;
        assignment.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(cancellationToken);
        return await GetMyTaskAsync(assignmentId, cancellationToken);
    }

    private async Task<TaskItem> LoadTaskForMutationAsync(int taskId, CancellationToken cancellationToken)
    {
        var task = await _db.Tasks
            .Include(t => t.Assignments)
                .ThenInclude(a => a.Employee)
            .SingleOrDefaultAsync(t => t.Id == taskId, cancellationToken);

        if (task is null)
        {
            throw NotFound("Task not found.");
        }

        if (!_accessScope.IsAdmin)
        {
            var managerId = _currentUser.RequiredUserId;
            var visibleToManager = _accessScope.IsManager &&
                task.CreatedById == managerId &&
                task.Assignments.Any(a => a.Employee.ManagerId == managerId);

            if (!visibleToManager)
            {
                throw NotFound("Task not found.");
            }
        }

        if (task.IsArchived)
        {
            throw new ApiException(
                StatusCodes.Status409Conflict,
                ErrorCodes.TaskArchived,
                "Archived tasks cannot be modified.");
        }

        return task;
    }

    private async Task ValidateAssignmentTargetsAsync(
        IReadOnlyCollection<CreateTaskAssignmentRequest> assignments,
        CancellationToken cancellationToken)
    {
        if (assignments.Count == 0)
        {
            throw new ApiException(
                StatusCodes.Status400BadRequest,
                ErrorCodes.ValidationFailed,
                "At least one employee must be assigned.");
        }

        var employeeIds = assignments.Select(a => a.EmployeeId).ToList();
        if (employeeIds.Distinct().Count() != employeeIds.Count)
        {
            throw new ApiException(
                StatusCodes.Status400BadRequest,
                ErrorCodes.ValidationFailed,
                "An employee cannot be selected more than once.");
        }

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        if (assignments.Any(a => a.DueDate == default || a.DueDate < today))
        {
            throw new ApiException(
                StatusCodes.Status400BadRequest,
                ErrorCodes.InvalidDueDate,
                "Due dates must be today or later.");
        }

        var isAdmin = _accessScope.IsAdmin;
        var managerId = isAdmin ? 0 : _currentUser.RequiredUserId;

        var validEmployeesQuery = _db.Users
            .AsNoTracking()
            .Where(u =>
                employeeIds.Contains(u.Id) &&
                u.Role == UserRole.Employee &&
                u.IsActive);

        if (!isAdmin)
        {
            validEmployeesQuery = validEmployeesQuery.Where(u => u.ManagerId == managerId);
        }

        var validCount = await validEmployeesQuery.CountAsync(cancellationToken);
        if (validCount != employeeIds.Count)
        {
            throw new ApiException(
                StatusCodes.Status400BadRequest,
                ErrorCodes.OutOfScope,
                "One or more selected employees are invalid or outside your authorized scope.");
        }
    }

    private async Task EnsureAssignmentAccessAsync(int employeeId, CancellationToken cancellationToken)
    {
        if (_accessScope.IsAdmin)
        {
            return;
        }

        if (!_accessScope.IsManager ||
            !await _accessScope.IsDirectReportAsync(employeeId, cancellationToken))
        {
            throw new ApiException(
                StatusCodes.Status403Forbidden,
                ErrorCodes.OutOfScope,
                "You are not allowed to manage this assignment.");
        }
    }

    private static TaskAssignmentDto ToAssignmentDto(EmployeeTask assignment, DateOnly today) => new()
    {
        Id = assignment.Id,
        TaskId = assignment.TaskId,
        EmployeeId = assignment.EmployeeId,
        EmployeeName = assignment.Employee.FullName,
        EmployeeEmail = assignment.Employee.Email,
        AssignedById = assignment.AssignedById,
        AssignedByName = assignment.AssignedBy.FullName,
        Status = assignment.Status.ToString(),
        DueDate = assignment.DueDate,
        AssignedAt = assignment.AssignedAt,
        CompletedAt = assignment.CompletedAt,
        IsOverdue = assignment.Status != ProgressStatus.Completed && assignment.DueDate < today
    };

    private static ApiException NotFound(string message) =>
        new(StatusCodes.Status404NotFound, ErrorCodes.NotFound, message);
}