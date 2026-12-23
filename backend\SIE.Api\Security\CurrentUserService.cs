using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using SIE.Api.Common;

namespace SIE.Api.Security;

public interface ICurrentUserService
{
    int? UserId { get; }

    string? Role { get; }

    bool IsAuthenticated { get; }

    bool IsAdmin { get; }

    int RequiredUserId { get; }

    bool IsInRole(string role);
}

public class CurrentUserService : ICurrentUserService
{
    private readonly IHttpContextAccessor _httpContextAccessor;

    public CurrentUserService(IHttpContextAccessor httpContextAccessor)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    public int? UserId
    {
        get
        {
            var value = _httpContextAccessor.HttpContext?.User.FindFirstValue(JwtRegisteredClaimNames.Sub);
            return int.TryParse(value, out var id) ? id : null;
        }
    }

    public string? Role => _httpContextAccessor.HttpContext?.User.FindFirstValue("role");

    public bool IsAuthenticated => _httpContextAccessor.HttpContext?.User.Identity?.IsAuthenticated == true;

    public bool IsAdmin => string.Equals(Role, "Admin", StringComparison.Ordinal);

    public int RequiredUserId =>
        UserId ?? throw new ApiException(StatusCodes.Status401Unauthorized, ErrorCodes.Unauthorized, "Authentication is required.");

    public bool IsInRole(string role)
    {
        return string.Equals(Role, role, StringComparison.Ordinal);
    }
}