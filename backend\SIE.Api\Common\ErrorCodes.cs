namespace SIE.Api.Common;

public static class ErrorCodes
{
    public const string ValidationFailed = "VALIDATION_FAILED";
    public const string Unauthorized = "UNAUTHORIZED";
    public const string Forbidden = "FORBIDDEN";
    public const string NotFound = "NOT_FOUND";
    public const string Conflict = "CONFLICT";
    public const string DuplicateRecord = "DUPLICATE_RECORD";
    public const string InvalidCredentials = "INVALID_CREDENTIALS";
    public const string AccountInactive = "ACCOUNT_INACTIVE";
    public const string InvalidPassword = "INVALID_PASSWORD";
    public const string InvalidStatusTransition = "INVALID_STATUS_TRANSITION";
    public const string OutOfScope = "OUT_OF_SCOPE";
    public const string LastAdmin = "LAST_ADMIN";
    public const string DepartmentNotEmpty = "DEPARTMENT_NOT_EMPTY";
    public const string UserReferenced = "USER_REFERENCED";
    public const string DuplicateAssignment = "DUPLICATE_ASSIGNMENT";
    public const string EmailAlreadyExists = "EMAIL_ALREADY_EXISTS";
    public const string DepartmentNameExists = "DEPARTMENT_NAME_EXISTS";
    public const string InvalidRoleConfiguration = "INVALID_ROLE_CONFIGURATION";
    public const string DepartmentRequired = "DEPARTMENT_REQUIRED";
    public const string ManagerRequired = "MANAGER_REQUIRED";
    public const string InvalidManager = "INVALID_MANAGER";
    public const string CannotDeleteSelf = "CANNOT_DELETE_SELF";
    public const string CannotDeactivateSelf = "CANNOT_DEACTIVATE_SELF";
    public const string LastActiveAdmin = "LAST_ACTIVE_ADMIN";
    public const string ManagerHasActiveReports = "MANAGER_HAS_ACTIVE_REPORTS";
    public const string EmployeeHasReferences = "EMPLOYEE_HAS_REFERENCES";
    public const string TaskArchived = "TASK_ARCHIVED";
    public const string AssignmentCompleted = "ASSIGNMENT_COMPLETED";
    public const string OnboardingStepExists = "ONBOARDING_STEP_EXISTS";
    public const string OnboardingStepInUse = "ONBOARDING_STEP_IN_USE";
    public const string InvalidDueDate = "INVALID_DUE_DATE";
    public const string InternalError = "INTERNAL_ERROR";
}