namespace LunaLearn.Api;

public sealed record Lesson(
    string Id,
    string Title,
    string Summary,
    int Minutes,
    string Body);

public sealed record Course(
    string Slug,
    string Title,
    string Summary,
    string Level,
    IReadOnlyList<Lesson> Lessons,
    string? Status = null,
    string? StatusNote = null);
