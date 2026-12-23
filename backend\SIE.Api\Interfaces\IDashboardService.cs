using SIE.Api.DTOs.Dashboard;

namespace SIE.Api.Interfaces;

public interface IDashboardService
{
    Task<AdminDashboardDto> GetAdminDashboardAsync(CancellationToken cancellationToken = default);

    Task<ManagerDashboardDto> GetManagerDashboardAsync(CancellationToken cancellationToken = default);

    Task<EmployeeDashboardDto> GetEmployeeDashboardAsync(CancellationToken cancellationToken = default);
}