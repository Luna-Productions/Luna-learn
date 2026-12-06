namespace LunaLearn.Api;

public sealed record Lesson(
    string Id,
    string Title,
    string Summary,
    int Minutes);

public sealed record Course(
    string Slug,
    string Title,
    string Summary,
    string Level,
    IReadOnlyList<Lesson> Lessons);
