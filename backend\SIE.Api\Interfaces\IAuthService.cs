using SIE.Api.DTOs.Auth;
using SIE.Api.DTOs.Users;

namespace SIE.Api.Interfaces;

public interface IAuthService
{
    Task<LoginResponse> LoginAsync(LoginRequest request, CancellationToken cancellationToken = default);

    Task<UserProfileDto> GetProfileAsync(int userId, CancellationToken cancellationToken = default);

    Task ChangePasswordAsync(int userId, ChangePasswordRequest request, CancellationToken cancellationToken = default);
}