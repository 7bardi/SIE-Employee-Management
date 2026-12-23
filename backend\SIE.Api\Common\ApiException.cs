namespace SIE.Api.Common;

/// <summary>
/// A controlled API failure carrying an HTTP status and a stable machine-readable code.
/// The Angular client can translate the code while still logging the English detail.
/// </summary>
public class ApiException : Exception
{
    public ApiException(int statusCode, string code, string message) : base(message)
    {
        StatusCode = statusCode;
        Code = code;
    }

    public int StatusCode { get; }

    public string Code { get; }
}