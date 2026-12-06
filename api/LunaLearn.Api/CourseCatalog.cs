using System.Text.Json;

namespace LunaLearn.Api;

/// <summary>
/// The course catalogue, loaded once from the embedded content/courses.json.
/// In-memory by design; see docs/architecture.md.
/// </summary>
public sealed class CourseCatalog
{
    private const string ResourceName = "LunaLearn.Api.Content.courses.json";

    private readonly Dictionary<string, Course> _courses;

    public CourseCatalog()
    {
        _courses = Load().ToDictionary(c => c.Slug, StringComparer.OrdinalIgnoreCase);
    }

    public IReadOnlyList<Course> All() =>
        _courses.Values.OrderBy(c => c.Title, StringComparer.Ordinal).ToArray();

    public Course? Find(string slug) => _courses.GetValueOrDefault(slug);

    public Lesson? FindLesson(string slug, string lessonId)
    {
        var course = Find(slug);
        return course?.Lessons.FirstOrDefault(
            l => string.Equals(l.Id, lessonId, StringComparison.OrdinalIgnoreCase));
    }

    private static IReadOnlyList<Course> Load()
    {
        using var stream = typeof(CourseCatalog).Assembly.GetManifestResourceStream(ResourceName)
            ?? throw new InvalidOperationException(
                $"Embedded course content '{ResourceName}' is missing from the assembly.");

        var courses = JsonSerializer.Deserialize<List<Course>>(stream, new JsonSerializerOptions
        {
            PropertyNameCaseInsensitive = true,
        });

        return courses is { Count: > 0 }
            ? courses
            : throw new InvalidOperationException("Course content is empty or unreadable.");
    }
}
