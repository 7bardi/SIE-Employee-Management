using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SIE.Api.DTOs.Dashboard;
using SIE.Api.Interfaces;

namespace SIE.Api.Controllers;

[ApiController]
[Route("api/dashboard")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly IDashboardService _dashboardService;

    public DashboardController(IDashboardService dashboardService)
    {
        _dashboardService = dashboardService;
    }

    [HttpGet("admin")]
    [Authorize(Policy = "AdminOnly")]
    [ProducesResponseType(typeof(AdminDashboardDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminDashboardDto>> GetAdminDashboard(CancellationToken cancellationToken)
    {
        return Ok(await _dashboardService.GetAdminDashboardAsync(cancellationToken));
    }

    [HttpGet("manager")]
    [Authorize(Policy = "ManagerOnly")]
    [ProducesResponseType(typeof(ManagerDashboardDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<ManagerDashboardDto>> GetManagerDashboard(CancellationToken cancellationToken)
    {
        return Ok(await _dashboardService.GetManagerDashboardAsync(cancellationToken));
    }

    [HttpGet("employee")]
    [Authorize(Policy = "EmployeeOnly")]
    [ProducesResponseType(typeof(EmployeeDashboardDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<EmployeeDashboardDto>> GetEmployeeDashboard(CancellationToken cancellationToken)
    {
        return Ok(await _dashboardService.GetEmployeeDashboardAsync(cancellationToken));
    }
}