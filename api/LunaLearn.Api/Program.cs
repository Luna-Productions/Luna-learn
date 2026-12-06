using LunaLearn.Api;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddSingleton<CourseCatalog>();

// Production sets Cors__AllowedOrigins__0 to the public site origin.
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? ["http://localhost:5173"];

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod());
});

var app = builder.Build();

app.UseCors();

app.MapGet("/api/v1/health", () => Results.Ok(new
{
    status = "ok",
    service = "luna-learn-api",
    version = "0.1.0",
}));

app.MapGet("/api/v1/courses", (CourseCatalog catalog) => Results.Ok(catalog.All()));

app.MapGet("/api/v1/courses/{slug}", (string slug, CourseCatalog catalog) =>
{
    var course = catalog.Find(slug);
    return course is null
        ? Results.NotFound(new { error = $"No course with slug '{slug}'." })
        : Results.Ok(course);
});

app.MapGet("/api/v1/courses/{slug}/lessons/{lessonId}",
    (string slug, string lessonId, CourseCatalog catalog) =>
{
    var lesson = catalog.FindLesson(slug, lessonId);
    return lesson is null
        ? Results.NotFound(new { error = $"No lesson '{lessonId}' in course '{slug}'." })
        : Results.Ok(lesson);
});

app.Run();

public partial class Program;
