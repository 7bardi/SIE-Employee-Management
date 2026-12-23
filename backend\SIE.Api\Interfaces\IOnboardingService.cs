using SIE.Api.DTOs.Common;
using SIE.Api.DTOs.Onboarding;
using SIE.Api.Models.Enums;

namespace SIE.Api.Interfaces;

public interface IOnboardingService
{
    Task<IReadOnlyList<OnboardingStepDto>> GetStepsAsync(bool includeInactive, CancellationToken cancellationToken = default);

    Task<OnboardingStepDto> CreateStepAsync(CreateOnboardingStepRequest request, CancellationToken cancellationToken = default);

    Task<OnboardingStepDto> UpdateStepAsync(int stepId, UpdateOnboardingStepRequest request, CancellationToken cancellationToken = default);

    Task DeleteStepAsync(int stepId, CancellationToken cancellationToken = default);

    Task<EmployeeOnboardingDto> GetEmployeeOnboardingAsync(int employeeId, CancellationToken cancellationToken = default);

    Task<EmployeeOnboardingDto> GetMyOnboardingAsync(CancellationToken cancellationToken = default);

    Task<EmployeeOnboardingDto> UpdateRecordStatusAsync(
        int recordId,
        ProgressStatus status,
        CancellationToken cancellationToken = default);

    Task<EmployeeOnboardingDto> SyncEmployeeAsync(int employeeId, CancellationToken cancellationToken = default);

    Task<OnboardingSummaryDto> GetSummaryAsync(int employeeId, CancellationToken cancellationToken = default);

    Task EnsureInitializedAsync(
        int employeeId,
        int assignedById,
        CancellationToken cancellationToken = default);
}