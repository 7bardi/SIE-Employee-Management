using SIE.Api.DTOs.Common;
using SIE.Api.DTOs.Team;
using SIE.Api.DTOs.Users;

namespace SIE.Api.Interfaces;

public interface ITeamService
{
    Task<PagedResult<TeamMemberDto>> GetTeamAsync(TeamQuery query, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<UserOptionDto>> GetOptionsAsync(CancellationToken cancellationToken = default);

    Task<UserDetailsDto> GetMemberAsync(int employeeId, CancellationToken cancellationToken = default);
}

[executed on device: DESKTOP-TD8JMQT (865db633-f4e4-46e9-802f-9f8111e52dd4)]