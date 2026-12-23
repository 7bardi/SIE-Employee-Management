using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SIE.Api.DTOs.Tasks;
using SIE.Api.Interfaces;

namespace SIE.Api.Controllers;

[ApiController]
[Route("api/assignments")]
[Authorize(Policy = "AdminOrManager")]
public class AssignmentsController : ControllerBase
{
    private readonly ITaskService _taskService;

    public AssignmentsController(ITaskService taskService)
    {
        _taskService = taskService;
    }

    [HttpPatch("{id:int}")]
    [ProducesResponseType(typeof(TaskAssignmentDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<TaskAssignmentDto>> UpdateAssignment(
        int id,
        [FromBody] UpdateAssignmentRequest request,
        CancellationToken cancellationToken)
    {
        return Ok(await _taskService.UpdateAssignmentAsync(id, request, cancellationToken));
    }

    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> DeleteAssignment(int id, CancellationToken cancellationToken)
    {
        await _taskService.DeleteAssignmentAsync(id, cancellationToken);
        return NoContent();
    }
}