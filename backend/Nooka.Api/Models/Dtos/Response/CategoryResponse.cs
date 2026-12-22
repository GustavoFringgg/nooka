namespace Nooka.Api.Models.Dtos.Response;

public record CategoryResponse(int Id, string Name, string? Description, string? Color, DateTime CreatedAt, DateTime UpdatedAt, int WordCount);
