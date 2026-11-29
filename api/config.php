<?php
/**
 * FishScan API — shared configuration and helper functions.
 * PHP 8.1 / XAMPP / MariaDB
 */
declare(strict_types=1);

/* ---------------------------------------------------------------- settings */

const DB_HOST = '127.0.0.1';
const DB_PORT = '3306';
const DB_NAME = 'fishscan_db';
const DB_USER = 'root';
const DB_PASS = '';               // XAMPP's default: root with an empty password

const MAX_IMAGE_BYTES = 5242880;  // 5 MB
const UPLOAD_DIR      = __DIR__ . '/uploads';   // scanned photos are stored here
const ALLOWED_IMAGE_MIME = [
    'image/jpeg' => 'jpg',
    'image/png'  => 'png',
    'image/webp' => 'webp',
];

/* ------------------------------------------------------------ HTTP headers */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept');
header('X-Content-Type-Options: nosniff');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

/* ------------------------------------------------------------- connection */

function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', DB_HOST, DB_PORT, DB_NAME);
        try {
            $pdo = new PDO($dsn, DB_USER, DB_PASS, [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ]);
        } catch (PDOException $e) {
            respond([
                'success' => false,
                'error'   => 'Database connection failed. Is MySQL running and was fishscan_db imported? ('
                             . $e->getMessage() . ')',
            ], 500);
        }
    }
    return $pdo;
}

/* ---------------------------------------------------------------- responses */

function respond(array $payload, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/** Successful response: { success: true, message: "...", data: ... } */
function ok(mixed $data = null, string $message = ''): void
{
    respond(['success' => true, 'message' => $message, 'data' => $data]);
}

/** Failed response: { success: false, error: "..." } */
function fail(string $error, int $status = 400): void
{
    respond(['success' => false, 'error' => $error], $status);
}

/* ------------------------------------------------------------------ inputs */

/**
 * Request body as an array.
 * Supports application/json *and* multipart/form-data (used for image upload).
 */
function request_body(): array
{
    $contentType = strtolower((string)($_SERVER['CONTENT_TYPE'] ?? ''));
    if (str_contains($contentType, 'multipart/form-data')) {
        return $_POST;
    }

    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        fail('Invalid JSON body.', 400);
    }
    return $decoded;
}

/** Read an integer field from $source, clamped to [$min, $max]. */
function int_field(array $source, string $key, int $min, int $max, bool $required = true, ?int $default = null): ?int
{
    if (!array_key_exists($key, $source) || $source[$key] === '' || $source[$key] === null) {
        if ($required) {
            fail("Missing field: {$key}", 422);
        }
        return $default;
    }
    $value = filter_var($source[$key], FILTER_VALIDATE_INT);
    if ($value === false || $value < $min || $value > $max) {
        fail("Field '{$key}' must be an integer between {$min} and {$max}.", 422);
    }
    return $value;
}

/** Read a float field from $source, clamped to [$min, $max]. */
function float_field(array $source, string $key, float $min, float $max, bool $required = true, ?float $default = null): ?float
{
    if (!array_key_exists($key, $source) || $source[$key] === '' || $source[$key] === null) {
        if ($required) {
            fail("Missing field: {$key}", 422);
        }
        return $default;
    }
    if (!is_numeric($source[$key])) {
        fail("Field '{$key}' must be a number.", 422);
    }
    $value = (float)$source[$key];
    if ($value < $min || $value > $max) {
        fail("Field '{$key}' must be between {$min} and {$max}.", 422);
    }
    return $value;
}

/** Optional free-text field, trimmed and truncated to $maxLen. */
function text_field(array $source, string $key, int $maxLen): ?string
{
    if (!array_key_exists($key, $source) || $source[$key] === null) {
        return null;
    }
    $value = trim((string)$source[$key]);
    if ($value === '') {
        return null;
    }
    return mb_substr($value, 0, $maxLen);
}

/* -------------------------------------------------------------------- urls */

/** Base URL of this API, e.g. http://192.168.254.105/FishScan/api */
function base_url(): string
{
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (int)($_SERVER['SERVER_PORT'] ?? 80) === 443;
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    $dir  = str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/'));

    return ($https ? 'https' : 'http') . '://' . $host . $dir;
}

/** Absolute URL for a stored image file (null when the record has no image). */
function image_url(?string $fileName): ?string
{
    if ($fileName === null || $fileName === '') {
        return null;
    }
    return base_url() . '/uploads/' . rawurlencode(basename($fileName));
}
