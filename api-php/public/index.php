<?php

declare(strict_types=1);

/**
 * Front controller for the PHP data service.
 *
 * Run it with the built-in server (development):
 *   php -S localhost:8080 -t api-php/public api-php/public/index.php
 *
 * Under Apache or nginx, point the document root at api-php/public and route
 * every request to index.php.
 */

require __DIR__ . '/../src/Catalog.php';

use LunaLearn\Php\Catalog;

function respond(int $status, array $payload): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), "\n";
    exit;
}

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('X-Content-Type-Options: nosniff');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}
if ($method !== 'GET') {
    respond(405, ['error' => 'Only GET is supported.']);
}

$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = '/' . trim((string) preg_replace('#^/api/v1#', '', $path), '/');

$contentPath = getenv('LUNA_COURSES_PATH') ?: __DIR__ . '/../../api/LunaLearn.Api/Content/courses.json';

try {
    $catalog = Catalog::fromFile($contentPath);
} catch (Throwable $error) {
    respond(500, ['error' => 'The catalogue is not readable.', 'detail' => $error->getMessage()]);
}

if ($path === '/health') {
    respond(200, ['status' => 'ok', 'courses' => count($catalog->all())]);
}

if ($path === '/catalogue') {
    respond(200, $catalog->facets());
}

if ($path === '/search') {
    $query = trim((string) ($_GET['q'] ?? ''));
    if ($query === '') {
        respond(400, ['error' => 'A query is required: /api/v1/search?q=term']);
    }

    $limit = (int) ($_GET['limit'] ?? 20);
    $hits = $catalog->search($query, $limit > 0 ? min($limit, 100) : 20);

    respond(200, ['query' => $query, 'count' => count($hits), 'hits' => $hits]);
}

if ($path === '/courses') {
    // A bare array, like the .NET API, so the React client can use either.
    respond(200, $catalog->filter(
        $_GET['q'] ?? null,
        $_GET['level'] ?? null,
        $_GET['status'] ?? null,
    ));
}

if (preg_match('#^/courses/([^/]+)/lessons/([^/]+)$#', $path, $matches) === 1) {
    $lesson = $catalog->lesson(urldecode($matches[1]), urldecode($matches[2]));
    if ($lesson === null) {
        respond(404, ['error' => 'No such lesson.']);
    }

    respond(200, $lesson);
}

if (preg_match('#^/courses/([^/]+)$#', $path, $matches) === 1) {
    $course = $catalog->find(urldecode($matches[1]));
    if ($course === null) {
        respond(404, ['error' => 'No such course.']);
    }

    respond(200, $course);
}

respond(404, ['error' => 'Unknown route.', 'path' => $path]);
