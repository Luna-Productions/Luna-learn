namespace LunaLearn.Api;

/// <summary>
/// The course catalogue. In-memory for the first version; see docs/architecture.md.
/// </summary>
public sealed class CourseCatalog
{
    private readonly Dictionary<string, Course> _courses;

    public CourseCatalog()
    {
        _courses = Seed().ToDictionary(c => c.Slug, StringComparer.OrdinalIgnoreCase);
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

    private static IEnumerable<Course> Seed() =>
    [
        new Course(
            "luna-ecosystem",
            "Getting started with the Luna ecosystem",
            "What Luna Productions builds, how the divisions fit together, and where each project actually stands.",
            "Introductory",
            [
                new Lesson("overview", "The shape of the ecosystem",
                    "Divisions, the Moon platform, and the difference between a proposal and an implementation.", 12),
                new Lesson("reading-status", "Reading project status honestly",
                    "How to read a status label, and why a paused project is documented rather than hidden.", 10),
                new Lesson("first-build", "Your first build",
                    "Clone a public repository, build it, and run its tests without guessing.", 18),
            ]),
        new Course(
            "avant-capability-reports",
            "Reading AvanT capability reports",
            "How AvanT measures host capacity, what the JSON reports contain, and where the boundary between measured and modelled capacity sits.",
            "Intermediate",
            [
                new Lesson("doctor", "The doctor report",
                    "What `avant doctor` discovers about CPU, affinity, cgroup quotas and memory.", 15),
                new Lesson("fabric", "Fabric and devices",
                    "How software-defined devices are composed over measured capacity.", 20),
                new Lesson("evidence", "Reading execution evidence",
                    "Wall time, CPU time, checksums and memory peaks: what the numbers do and do not prove.", 16),
            ]),
        new Course(
            "moonln-runtime",
            "Inside the MoonLn runtime",
            "The runtime's boundary, its ABI, and why the language lives outside it.",
            "Advanced",
            [
                new Lesson("boundary", "One stable boundary",
                    "Contexts, module images and the generation-checked handle table.", 20),
                new Lesson("abi", "The C ABI",
                    "Why the runtime exposes C, and how .NET reaches it through .NetMoon.", 22),
                new Lesson("opcodes", "MoIR v0 and its limits",
                    "Eight opcodes, no calls, no memory: what the current slice can and cannot run.", 18),
            ]),
    ];
}
