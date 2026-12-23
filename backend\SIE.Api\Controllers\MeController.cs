using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SIE.Api.DTOs.Common;
using SIE.Api.DTOs.Onboarding;
using SIE.Api.DTOs.Tasks;
using SIE.Api.Interfaces;

namespace SIE.Api.Controllers;

[ApiController]
[Route("api/me")]
[Authorize(Policy = "EmployeeOnly")]
public class MeController : ControllerBase
{
    private readonly ITaskService _taskService;
    private readonly IOnboardingService _onboardingService;

    public MeController(ITaskService taskService, IOnboardingService onboardingService)
    {
        _taskService = taskService;
        _onboardingService = onboardingService;
    }

    [HttpGet("tasks")]
    [ProducesResponseType(typeof(PagedResult<MyTaskDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResult<MyTaskDto>>> GetMyTasks(
        [FromQuery] MyTaskQuery query,
        CancellationToken cancellationToken)
    {
        return Ok(await _taskService.GetMyTasksAsync(query, cancellationToken));
    }

    [HttpGet("tasks/{assignmentId:int}")]
    [ProducesResponseType(typeof(MyTaskDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<MyTaskDto>> GetMyTask(
        int assignmentId,
        CancellationToken cancellationToken)
    {
        return Ok(await _taskService.GetMyTaskAsync(assignmentId, cancellationToken));
    }

    [HttpPatch("tasks/{assignmentId:int}/status")]
    [ProducesResponseType(typeof(MyTaskDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<MyTaskDto>> UpdateMyTaskStatus(
        int assignmentId,
        [FromBody] UpdateMyTaskStatusRequest request,
        CancellationToken cancellationToken)
    {
        return Ok(await _taskService.UpdateMyTaskStatusAsync(
            assignmentId,
            request.Status!.Value,
            cancellationToken));
    }

    [HttpGet("onboarding")]
    [ProducesResponseType(typeof(EmployeeOnboardingDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<EmployeeOnboardingDto>> GetMyOnboarding(CancellationToken cancellationToken)
    {
        return Ok(await _onboardingService.GetMyOnboardingAsync(cancellationToken));
    }
}

[executed on device: DESKTOP-TD8JMQT (865db633-f4e4-46e9-802f-9f8111e52dd4)]