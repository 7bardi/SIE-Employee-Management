using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SIE.Api.DTOs.Onboarding;
using SIE.Api.Interfaces;

namespace SIE.Api.Controllers;

[ApiController]
[Route("api/onboarding")]
[Authorize(Policy = "AdminOrManager")]
public class OnboardingController : ControllerBase
{
    private readonly IOnboardingService _onboardingService;

    public OnboardingController(IOnboardingService onboardingService)
    {
        _onboardingService = onboardingService;
    }

    [HttpGet("steps")]
    [ProducesResponseType(typeof(IReadOnlyList<OnboardingStepDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<OnboardingStepDto>>> GetSteps(
        [FromQuery] bool includeInactive,
        CancellationToken cancellationToken)
    {
        return Ok(await _onboardingService.GetStepsAsync(includeInactive, cancellationToken));
    }

    [HttpPost("steps")]
    [Authorize(Policy = "AdminOnly")]
    [ProducesResponseType(typeof(OnboardingStepDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<OnboardingStepDto>> CreateStep(
        [FromBody] CreateOnboardingStepRequest request,
        CancellationToken cancellationToken)
    {
        var step = await _onboardingService.CreateStepAsync(request, cancellationToken);
        return CreatedAtAction(nameof(GetSteps), new { includeInactive = true }, step);
    }

    [HttpPut("steps/{id:int}")]
    [Authorize(Policy = "AdminOnly")]
    [ProducesResponseType(typeof(OnboardingStepDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<OnboardingStepDto>> UpdateStep(
        int id,
        [FromBody] UpdateOnboardingStepRequest request,
        CancellationToken cancellationToken)
    {
        return Ok(await _onboardingService.UpdateStepAsync(id, request, cancellationToken));
    }

    [HttpDelete("steps/{id:int}")]
    [Authorize(Policy = "AdminOnly")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> DeleteStep(int id, CancellationToken cancellationToken)
    {
        await _onboardingService.DeleteStepAsync(id, cancellationToken);
        return NoContent();
    }

    [HttpGet("employees/{employeeId:int}")]
    [ProducesResponseType(typeof(EmployeeOnboardingDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<EmployeeOnboardingDto>> GetEmployeeOnboarding(
        int employeeId,
        CancellationToken cancellationToken)
    {
        return Ok(await _onboardingService.GetEmployeeOnboardingAsync(employeeId, cancellationToken));
    }

    [HttpPatch("records/{recordId:int}")]
    [ProducesResponseType(typeof(EmployeeOnboardingDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<EmployeeOnboardingDto>> UpdateRecord(
        int recordId,
        [FromBody] UpdateOnboardingStatusRequest request,
        CancellationToken cancellationToken)
    {
        return Ok(await _onboardingService.UpdateRecordStatusAsync(recordId, request.Status, cancellationToken));
    }

    [HttpPost("employees/{employeeId:int}/sync")]
    [ProducesResponseType(typeof(EmployeeOnboardingDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<EmployeeOnboardingDto>> SyncEmployee(
        int employeeId,
        CancellationToken cancellationToken)
    {
        return Ok(await _onboardingService.SyncEmployeeAsync(employeeId, cancellationToken));
    }
}