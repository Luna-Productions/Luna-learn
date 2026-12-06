using LunaLearn.Api;
using Xunit;

namespace LunaLearn.Api.Tests;

public class CourseCatalogTests
{
    private readonly CourseCatalog _catalog = new();

    [Fact]
    public void Catalog_is_not_empty()
    {
        Assert.NotEmpty(_catalog.All());
    }

    [Fact]
    public void Slugs_are_unique()
    {
        var slugs = _catalog.All().Select(c => c.Slug).ToArray();
        Assert.Equal(slugs.Length, slugs.Distinct(StringComparer.OrdinalIgnoreCase).Count());
    }

    [Fact]
    public void Find_is_case_insensitive()
    {
        var course = _catalog.Find("LUNA-ECOSYSTEM");

        Assert.NotNull(course);
        Assert.Equal("luna-ecosystem", course!.Slug);
    }

    [Fact]
    public void Unknown_slug_returns_null()
    {
        Assert.Null(_catalog.Find("does-not-exist"));
    }

    [Fact]
    public void Every_course_has_lessons_with_positive_duration()
    {
        foreach (var course in _catalog.All())
        {
            Assert.NotEmpty(course.Lessons);
            Assert.All(course.Lessons, lesson => Assert.True(lesson.Minutes > 0));
        }
    }

    [Fact]
    public void Every_lesson_has_a_body()
    {
        foreach (var course in _catalog.All())
        {
            Assert.All(course.Lessons, lesson =>
            {
                Assert.False(string.IsNullOrWhiteSpace(lesson.Body));
                Assert.True(lesson.Body.Length > 200,
                    $"{course.Slug}/{lesson.Id} reads as a placeholder, not a lesson.");
            });
        }
    }

    [Fact]
    public void A_course_that_is_not_ready_carries_the_warning()
    {
        var course = _catalog.Find("luna-script");

        Assert.NotNull(course);
        Assert.Equal("Not ready", course!.Status);
        Assert.False(string.IsNullOrWhiteSpace(course.StatusNote));
    }

    [Fact]
    public void Every_status_is_explained()
    {
        foreach (var course in _catalog.All().Where(c => c.Status is not null))
        {
            Assert.False(string.IsNullOrWhiteSpace(course.StatusNote),
                $"{course.Slug} has a status but no note.");
        }
    }

    [Fact]
    public void Lesson_lookup_is_scoped_to_its_course()
    {
        Assert.NotNull(_catalog.FindLesson("luna-ecosystem", "overview"));
        Assert.Null(_catalog.FindLesson("moonln-runtime", "overview"));
    }

    [Fact]
    public void Lesson_lookup_returns_the_body()
    {
        var lesson = _catalog.FindLesson("luna-ecosystem", "overview");

        Assert.NotNull(lesson);
        Assert.Contains("Neko AI", lesson!.Body);
    }
}
