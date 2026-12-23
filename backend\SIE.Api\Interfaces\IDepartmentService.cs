using SIE.Api.DTOs.Common;
using SIE.Api.DTOs.Departments;

namespace SIE.Api.Interfaces;

public interface IDepartmentService
{
    Task<PagedResult<DepartmentDto>> GetDepartmentsAsync(
        DepartmentQuery query,
        CancellationToken cancellationToken = default);

    Task<DepartmentDetailsDto> GetDepartmentAsync(int departmentId, CancellationToken cancellationToken = default);

    Task<DepartmentDto> CreateDepartmentAsync(
        CreateDepartmentRequest request,
        CancellationToken cancellationToken = default);

    Task<DepartmentDto> UpdateDepartmentAsync(
        int departmentId,
        UpdateDepartmentRequest request,
        CancellationToken cancellationToken = default);

    Task DeleteDepartmentAsync(int departmentId, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<DepartmentOptionDto>> GetLookupAsync(CancellationToken cancellationToken = default);
}