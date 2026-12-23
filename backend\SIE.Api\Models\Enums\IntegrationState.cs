namespace SIE.Api.Models.Enums;

/// <summary>
/// Derived integration state. It is calculated from onboarding progress and is never persisted.
/// </summary>
public enum IntegrationState
{
    NotStarted = 0,
    InProgress = 1,
    Completed = 2
}