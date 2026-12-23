using System.ComponentModel.DataAnnotations;

namespace SIE.Api.Security;

public sealed class JwtOptions
{
    public const string SectionName = "Jwt";

    [Required(ErrorMessage = "JWT issuer is required.")]
    public string Issuer { get; set; } = "SIE.Api";

    [Required(ErrorMessage = "JWT audience is required.")]
    public string Audience { get; set; } = "SIE.Client";

    [Required(ErrorMessage = "JWT signing key is required.")]
    [MinLength(32, ErrorMessage = "JWT signing key must contain at least 32 characters.")]
    public string Key { get; set; } = string.Empty;

    [Range(5, 1440, ErrorMessage = "JWT expiry must be between 5 and 1440 minutes.")]
    public int ExpiryMinutes { get; set; } = 120;
}