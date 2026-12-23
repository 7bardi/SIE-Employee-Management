using SIE.Api.DTOs.Users;
using SIE.Api.Models.Entities;

namespace SIE.Api.Mappings;

public static class UserMappings
{
    public static UserProfileDto ToProfileDto(this User user)
    {
        return new UserProfileDto
        {
            Id = user.Id,
            FirstName = user.FirstName,
            LastName = user.LastName,
            FullName = user.FullName,
            Email = user.Email,
            Phone = user.Phone,
            Role = user.Role.ToString(),
            DepartmentId = user.DepartmentId,
            DepartmentName = user.Department?.Name,
            ManagerId = user.ManagerId,
            ManagerName = user.Manager?.FullName,
            IsActive = user.IsActive,
            CreatedAt = user.CreatedAt,
            LastLoginAt = user.LastLoginAt
        };
    }
}