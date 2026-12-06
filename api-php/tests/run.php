<?php

declare(strict_types=1);

require __DIR__ . '/../src/Catalog.php';

use LunaLearn\Php\Catalog;

$failures = 0;

function check(string $name, callable $test): void
{
    global $failures;

    try {
        $test();
        echo "  ok   {$name}\n";
    } catch (Throwable $error) {
        $failures++;
        echo "  FAIL {$name}: {$error->getMessage()}\n";
    }
}

function assertSameValue(mixed $expected, mixed $actual, string $message = ''): void
{
    if ($expected !== $actual) {
        throw new RuntimeException(
            $message !== ''
                ? $message
                : 'expected ' . var_export($expected, true) . ', got ' . var_export($actual, true)
        );
    }
}

function assertTrueValue(bool $condition, string $message): void
{
    if (!$condition) {
        throw new RuntimeException($message);
    }
}

$path = getenv('LUNA_COURSES_PATH') ?: __DIR__ . '/../../api/LunaLearn.Api/Content/courses.json';
$catalog = Catalog::fromFile($path);

check('loads the catalogue', function () use ($catalog): void {
    assertSameValue(4, count($catalog->all()));
});

check('finds a course regardless of case', function () use ($catalog): void {
    $course = $catalog->find('LUNA-SCRIPT');
    assertTrueValue($course !== null, 'luna-script not found');
    assertSameValue('luna-script', $course['slug']);
});

check('returns null for an unknown course', function () use ($catalog): void {
    assertSameValue(null, $catalog->find('does-not-exist'));
});

check('scopes lesson lookup to its course', function () use ($catalog): void {
    assertTrueValue($catalog->lesson('luna-script', 'not-ready') !== null, 'lesson missing');
    assertSameValue(null, $catalog->lesson('moonln-runtime', 'not-ready'));
});

check('filters by level', function () use ($catalog): void {
    $advanced = $catalog->filter(null, 'Advanced');
    assertSameValue(2, count($advanced));
});

check('filters by status', function () use ($catalog): void {
    $pending = $catalog->filter(null, null, 'Not ready');
    assertSameValue(1, count($pending));
    assertSameValue('luna-script', $pending[0]['slug']);
});

check('filters by text across lessons', function () use ($catalog): void {
    $courses = $catalog->filter('step budget');
    assertTrueValue(count($courses) >= 1, 'no course matched a body phrase');
});

check('combines text, level and status', function () use ($catalog): void {
    assertSameValue(1, count($catalog->filter('compiler', 'Advanced', 'Not ready')));
    assertSameValue(0, count($catalog->filter('compiler', 'Introductory', 'Not ready')));
});

check('ranks a title match above a body match', function () use ($catalog): void {
    $hits = $catalog->search('compiler plan');
    assertTrueValue($hits !== [], 'no hits');
    assertSameValue('title', $hits[0]['field']);
    assertSameValue('compiler-plan', $hits[0]['lessonId']);
});

check('keeps multibyte text intact around a match', function () use ($catalog): void {
    $hits = $catalog->search('paused');
    assertTrueValue($hits !== [], 'no hits');
    assertTrueValue(
        mb_check_encoding($hits[0]['snippet'], 'UTF-8'),
        'snippet is not valid UTF-8'
    );
    assertTrueValue(str_contains($hits[0]['snippet'], 'paused'), 'snippet lost the term');
});

check('returns a snippet around a body match', function () use ($catalog): void {
    $hits = $catalog->search('step budget');
    assertTrueValue($hits !== [], 'no hits');
    assertSameValue('body', $hits[0]['field']);
    assertTrueValue(str_contains($hits[0]['snippet'], 'step budget'), 'snippet does not contain the term');
});

check('searches case insensitively', function () use ($catalog): void {
    assertSameValue(count($catalog->search('VERIFIER')), count($catalog->search('verifier')));
});

check('returns nothing for an unknown term', function () use ($catalog): void {
    assertSameValue([], $catalog->search('kubernetes'));
});

check('honours the limit', function () use ($catalog): void {
    assertSameValue(1, count($catalog->search('the', 1)));
});

check('reports facets', function () use ($catalog): void {
    $facets = $catalog->facets();
    assertSameValue(4, $facets['courses']);
    assertSameValue(13, $facets['lessons']);
    assertTrueValue($facets['minutes'] > 0, 'minutes not counted');

    $names = array_column($facets['statuses'], 'name');
    assertTrueValue(in_array('Not ready', $names, true), 'status facet missing');
});

check('every lesson has a body longer than a placeholder', function () use ($catalog): void {
    foreach ($catalog->all() as $course) {
        foreach ($course['lessons'] as $lesson) {
            assertTrueValue(
                mb_strlen(trim((string) $lesson['body'])) > 200,
                "{$course['slug']}/{$lesson['id']} reads as a placeholder"
            );
        }
    }
});

echo $failures === 0 ? "\nAll PHP tests passed.\n" : "\n{$failures} PHP test(s) failed.\n";
exit($failures === 0 ? 0 : 1);
