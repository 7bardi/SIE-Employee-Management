using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SIE.Api.DTOs.Common;
using SIE.Api.DTOs.Team;
using SIE.Api.DTOs.Users;
using SIE.Api.Interfaces;

namespace SIE.Api.Controllers;

[ApiController]
[Route("api/team")]
[Authorize(Policy = "ManagerOnly")]
public class TeamController : ControllerBase
{
    private readonly ITeamService _teamService;

    public TeamController(ITeamService teamService)
    {
        _teamService = teamService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<TeamMemberDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResult<TeamMemberDto>>> GetTeam(
        [FromQuery] TeamQuery query,
        CancellationToken cancellationToken)
    {
        return Ok(await _teamService.GetTeamAsync(query, cancellationToken));
    }

    [HttpGet("options")]
    [ProducesResponseType(typeof(IReadOnlyList<UserOptionDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<UserOptionDto>>> GetOptions(CancellationToken cancellationToken)
    {
        return Ok(await _teamService.GetOptionsAsync(cancellationToken));
    }

    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(UserDetailsDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<UserDetailsDto>> GetMember(int id, CancellationToken cancellationToken)
    {
        return Ok(await _teamService.GetMemberAsync(id, cancellationToken));
    }
}