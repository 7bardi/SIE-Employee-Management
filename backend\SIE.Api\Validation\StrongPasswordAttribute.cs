using System.Text.RegularExpressions;
using System.ComponentModel.DataAnnotations;

namespace SIE.Api.Validation;

[AttributeUsage(AttributeTargets.Property | AttributeTargets.Field | AttributeTargets.Parameter)]
public sealed class StrongPasswordAttribute : ValidationAttribute
{
    private static readonly Regex PasswordPattern = new(
        @"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,100}$",
        RegexOptions.Compiled | RegexOptions.CultureInvariant);

    public StrongPasswordAttribute()
        : base("Password must be 8 to 100 characters long and contain at least one uppercase letter, one lowercase letter and one digit.")
    {
    }

    public override bool IsValid(object? value)
    {
        return value is string password && PasswordPattern.IsMatch(password);
    }
}