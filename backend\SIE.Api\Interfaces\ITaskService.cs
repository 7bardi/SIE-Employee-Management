using SIE.Api.DTOs.Common;
using SIE.Api.DTOs.Tasks;
using SIE.Api.Models.Enums;

namespace SIE.Api.Interfaces;

public interface ITaskService
{
    Task<PagedResult<TaskListItemDto>> GetTasksAsync(TaskQuery query, CancellationToken cancellationToken = default);

    Task<TaskDetailsDto> GetTaskAsync(int taskId, CancellationToken cancellationToken = default);

    Task<TaskDetailsDto> CreateTaskAsync(CreateTaskRequest request, CancellationToken cancellationToken = default);

    Task<TaskDetailsDto> UpdateTaskAsync(
        int taskId,
        UpdateTaskRequest request,
        CancellationToken cancellationToken = default);

    Task ArchiveTaskAsync(int taskId, CancellationToken cancellationToken = default);

    Task<TaskDetailsDto> AssignEmployeesAsync(
        int taskId,
        AssignTaskRequest request,
        CancellationToken cancellationToken = default);

    Task<TaskAssignmentDto> UpdateAssignmentAsync(
        int assignmentId,
        UpdateAssignmentRequest request,
        CancellationToken cancellationToken = default);

    Task DeleteAssignmentAsync(int assignmentId, CancellationToken cancellationToken = default);

    Task<PagedResult<MyTaskDto>> GetMyTasksAsync(
        MyTaskQuery query,
        CancellationToken cancellationToken = default);

    Task<MyTaskDto> GetMyTaskAsync(int assignmentId, CancellationToken cancellationToken = default);

    Task<MyTaskDto> UpdateMyTaskStatusAsync(
        int assignmentId,
        ProgressStatus status,
        CancellationToken cancellationToken = default);
}