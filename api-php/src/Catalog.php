<?php

declare(strict_types=1);

namespace LunaLearn\Php;

use RuntimeException;

/**
 * The course catalogue as the PHP data service sees it: one JSON file, loaded
 * once per request, then filtered and searched in memory.
 *
 * The search ranking mirrors web/src/search.ts so a client gets the same order
 * whether it filters in the browser or asks the service.
 */
final class Catalog
{
    private const RANK = ['title' => 0, 'summary' => 1, 'course' => 2, 'body' => 3];
    private const SNIPPET_BEFORE = 60;
    private const SNIPPET_AFTER = 110;

    /** @param list<array<string, mixed>> $courses */
    private function __construct(private readonly array $courses)
    {
    }

    public static function fromFile(string $path): self
    {
        $raw = @file_get_contents($path);
        if ($raw === false) {
            throw new RuntimeException("Course content is not readable: {$path}");
        }

        $decoded = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
        if (!is_array($decoded) || $decoded === []) {
            throw new RuntimeException('Course content is empty or is not a list.');
        }

        return new self(array_values($decoded));
    }

    /** @param list<array<string, mixed>> $courses */
    public static function fromArray(array $courses): self
    {
        return new self(array_values($courses));
    }

    /** @return list<array<string, mixed>> */
    public function all(): array
    {
        return $this->courses;
    }

    /** @return array<string, mixed>|null */
    public function find(string $slug): ?array
    {
        foreach ($this->courses as $course) {
            if (strcasecmp((string) $course['slug'], $slug) === 0) {
                return $course;
            }
        }

        return null;
    }

    /** @return array<string, mixed>|null */
    public function lesson(string $slug, string $lessonId): ?array
    {
        $course = $this->find($slug);
        if ($course === null) {
            return null;
        }

        foreach ($course['lessons'] as $lesson) {
            if (strcasecmp((string) $lesson['id'], $lessonId) === 0) {
                return $lesson;
            }
        }

        return null;
    }

    /**
     * Course-level filtering: text, level and status combine with AND. Text
     * matches anywhere in the course, so a lesson body keeps its course in the
     * result set.
     *
     * @return list<array<string, mixed>>
     */
    public function filter(?string $query = null, ?string $level = null, ?string $status = null): array
    {
        $needle = self::lower(trim((string) $query));
        $out = [];

        foreach ($this->courses as $course) {
            if ($level !== null && strcasecmp((string) $course['level'], $level) !== 0) {
                continue;
            }
            if ($status !== null && strcasecmp((string) ($course['status'] ?? ''), $status) !== 0) {
                continue;
            }
            if ($needle !== '' && !$this->matches($course, $needle)) {
                continue;
            }
            $out[] = $course;
        }

        return $out;
    }

    /**
     * Lesson-level search, ranked: title, then summary, then course title, then
     * body. Each hit carries the text around the match.
     *
     * @return list<array<string, mixed>>
     */
    public function search(string $query, int $limit = 20): array
    {
        $needle = self::lower(trim($query));
        if ($needle === '' || $limit < 1) {
            return [];
        }

        $hits = [];

        foreach ($this->courses as $course) {
            $inCourse = self::contains((string) $course['title'], $needle);

            foreach ($course['lessons'] as $lesson) {
                $inTitle = self::contains((string) $lesson['title'], $needle);
                $inSummary = self::contains((string) $lesson['summary'], $needle);
                $inBody = self::contains((string) $lesson['body'], $needle);

                if (!$inTitle && !$inSummary && !$inBody && !$inCourse) {
                    continue;
                }

                $field = $inTitle ? 'title' : ($inSummary ? 'summary' : ($inBody ? 'body' : 'course'));

                $hits[] = [
                    'courseSlug' => (string) $course['slug'],
                    'courseTitle' => (string) $course['title'],
                    'lessonId' => (string) $lesson['id'],
                    'lessonTitle' => (string) $lesson['title'],
                    'minutes' => (int) $lesson['minutes'],
                    'field' => $field,
                    'snippet' => $inBody
                        ? self::excerpt((string) $lesson['body'], $needle)
                        : (string) $lesson['summary'],
                ];
            }
        }

        usort($hits, static fn (array $a, array $b): int => self::RANK[$a['field']] <=> self::RANK[$b['field']]);

        return array_slice($hits, 0, $limit);
    }

    /**
     * The counts a filter interface needs: totals, and how many courses sit in
     * each level and each status.
     *
     * @return array<string, mixed>
     */
    public function facets(): array
    {
        $levels = [];
        $statuses = [];
        $lessons = 0;
        $minutes = 0;

        foreach ($this->courses as $course) {
            $level = (string) $course['level'];
            $levels[$level] = ($levels[$level] ?? 0) + 1;

            $status = $course['status'] ?? null;
            if (is_string($status) && $status !== '') {
                $statuses[$status] = ($statuses[$status] ?? 0) + 1;
            }

            $lessons += count($course['lessons']);
            foreach ($course['lessons'] as $lesson) {
                $minutes += (int) $lesson['minutes'];
            }
        }

        ksort($levels);

        return [
            'courses' => count($this->courses),
            'lessons' => $lessons,
            'minutes' => $minutes,
            'levels' => self::counts($levels),
            'statuses' => self::counts($statuses),
        ];
    }

    /** @param array<string, mixed> $course */
    private function matches(array $course, string $needle): bool
    {
        if (self::contains((string) $course['title'], $needle)
            || self::contains((string) $course['summary'], $needle)) {
            return true;
        }

        foreach ($course['lessons'] as $lesson) {
            if (self::contains((string) $lesson['title'], $needle)
                || self::contains((string) $lesson['summary'], $needle)
                || self::contains((string) $lesson['body'], $needle)) {
                return true;
            }
        }

        return false;
    }

    private static function contains(string $haystack, string $needle): bool
    {
        return str_contains(self::lower($haystack), $needle);
    }

    private static function lower(string $value): string
    {
        return function_exists('mb_strtolower') ? mb_strtolower($value, 'UTF-8') : strtolower($value);
    }

    /**
     * Byte offsets and character offsets are not interchangeable once the text
     * contains em dashes or curly quotes, so each side uses the same unit.
     */
    private static function excerpt(string $text, string $needle): string
    {
        $body = preg_replace('/[#*_`>]/', '', $text) ?? $text;
        $body = trim((string) preg_replace('/\s+/u', ' ', $body));

        $multibyte = function_exists('mb_strpos');
        $haystack = self::lower($body);

        $index = $multibyte
            ? mb_strpos($haystack, $needle, 0, 'UTF-8')
            : strpos($haystack, $needle);
        $length = $multibyte ? mb_strlen($body, 'UTF-8') : strlen($body);
        $needleLength = $multibyte ? mb_strlen($needle, 'UTF-8') : strlen($needle);
        $slice = static fn (int $start, int $size): string => $multibyte
            ? mb_substr($body, $start, $size, 'UTF-8')
            : substr($body, $start, $size);

        if ($index === false) {
            $head = $slice(0, self::SNIPPET_BEFORE + self::SNIPPET_AFTER);
            return $head === $body ? $head : $head . '…';
        }

        $start = max(0, $index - self::SNIPPET_BEFORE);
        $end = min($length, $index + $needleLength + self::SNIPPET_AFTER);

        return ($start > 0 ? '…' : '') . trim($slice($start, $end - $start)) . ($end < $length ? '…' : '');
    }

    /** @param array<string, int> $counts @return list<array{name: string, count: int}> */
    private static function counts(array $counts): array
    {
        $out = [];
        foreach ($counts as $name => $count) {
            $out[] = ['name' => (string) $name, 'count' => $count];
        }

        return $out;
    }
}
