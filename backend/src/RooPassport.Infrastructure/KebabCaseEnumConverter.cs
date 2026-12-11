using System.Text.Json;

using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace RooPassport.Infrastructure;

/// <summary>
/// Stores an enum as the same lower-case words the API contract uses, such as <c>checked-in</c>, so a row reads
/// the same in the database as it does in a response.
/// </summary>
internal sealed class KebabCaseEnumConverter<TEnum>() : ValueConverter<TEnum, string>(
    value => JsonNamingPolicy.KebabCaseLower.ConvertName(value.ToString()),
    text => Enum.Parse<TEnum>(text.Replace("-", string.Empty, StringComparison.Ordinal), true))
    where TEnum : struct, Enum;
