using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SIE.Api.DTOs.Common;
using SIE.Api.DTOs.Users;
using SIE.Api.Interfaces;

namespace SIE.Api.Controllers;

[ApiController]
[Route("api/users")]
[Authorize(Policy = "AdminOnly")]
public class UsersController : ControllerBase
{
    private readonly IUserService _userService;

    public UsersController(IUserService userService)
    {
        _userService = userService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<UserListItemDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResult<UserListItemDto>>> GetUsers(
        [FromQuery] UserQuery query,
        CancellationToken cancellationToken)
    {
        return Ok(await _userService.GetUsersAsync(query, cancellationToken));
    }

    [HttpGet("managers")]
    [ProducesResponseType(typeof(IReadOnlyList<ManagerOptionDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<ManagerOptionDto>>> GetManagers(CancellationToken cancellationToken)
    {
        return Ok(await _userService.GetManagersAsync(cancellationToken));
    }

    [HttpGet("options")]
    [ProducesResponseType(typeof(IReadOnlyList<UserOptionDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<UserOptionDto>>> GetEmployeeOptions(
        [FromQuery] int? departmentId,
        CancellationToken cancellationToken)
    {
        return Ok(await _userService.GetEmployeeOptionsAsync(departmentId, cancellationToken));
    }

    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(UserDetailsDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<UserDetailsDto>> GetUser(int id, CancellationToken cancellationToken)
    {
        return Ok(await _userService.GetUserAsync(id, cancellationToken));
    }

    [HttpPost]
    [ProducesResponseType(typeof(UserDetailsDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<UserDetailsDto>> CreateUser(
        [FromBody] CreateUserRequest request,
        CancellationToken cancellationToken)
    {
        var user = await _userService.CreateUserAsync(request, cancellationToken);
        return CreatedAtAction(nameof(GetUser), new { id = user.Profile.Id }, user);
    }

    [HttpPut("{id:int}")]
    [ProducesResponseType(typeof(UserDetailsDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<UserDetailsDto>> UpdateUser(
        int id,
        [FromBody] UpdateUserRequest request,
        CancellationToken cancellationToken)
    {
        return Ok(await _userService.UpdateUserAsync(id, request, cancellationToken));
    }

    [HttpPatch("{id:int}/status")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpdateStatus(
        int id,
        [FromBody] UpdateUserStatusRequest request,
        CancellationToken cancellationToken)
    {
        await _userService.UpdateStatusAsync(id, request, cancellationToken);
        return NoContent();
    }

    [HttpPost("{id:int}/reset-password")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ResetPassword(
        int id,
        [FromBody] ResetUserPasswordRequest request,
        CancellationToken cancellationToken)
    {
        await _userService.ResetPasswordAsync(id, request, cancellationToken);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> DeleteUser(int id, CancellationToken cancellationToken)
    {
        await _userService.DeleteUserAsync(id, cancellationToken);
        return NoContent();
    }
}