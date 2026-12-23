using SIE.Api.DTOs.Common;
using SIE.Api.DTOs.Users;

namespace SIE.Api.Interfaces;

public interface IUserService
{
    Task<PagedResult<UserListItemDto>> GetUsersAsync(UserQuery query, CancellationToken cancellationToken = default);

    Task<UserDetailsDto> GetUserAsync(int userId, CancellationToken cancellationToken = default);

    Task<UserDetailsDto> CreateUserAsync(CreateUserRequest request, CancellationToken cancellationToken = default);

    Task<UserDetailsDto> UpdateUserAsync(int userId, UpdateUserRequest request, CancellationToken cancellationToken = default);

    Task UpdateStatusAsync(int userId, UpdateUserStatusRequest request, CancellationToken cancellationToken = default);

    Task DeleteUserAsync(int userId, CancellationToken cancellationToken = default);

    Task ResetPasswordAsync(int userId, ResetUserPasswordRequest request, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<ManagerOptionDto>> GetManagersAsync(CancellationToken cancellationToken = default);

    Task<IReadOnlyList<UserOptionDto>> GetEmployeeOptionsAsync(
        int? departmentId,
        CancellationToken cancellationToken = default);
}