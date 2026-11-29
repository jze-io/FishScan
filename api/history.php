<?php
/**
 * FishScan API — CRUD + archive for scan history.
 *
 *   GET     history.php                    list ( ?status=active|archived|all &search=&limit=&offset= )
 *   GET     history.php?id=1               read one
 *   POST    history.php                    create  (JSON or multipart/form-data with an "image" file)
 *   PUT     history.php?id=1               update  (JSON body: note / fish_index / confidence / top_predictions)
 *   DELETE  history.php?id=1               delete permanently (removes the stored image too)
 *   POST    history.php?action=archive&id=1   archive  (soft delete, keeps the row)
 *   POST    history.php?action=restore&id=1   restore from archive
 *
 * Every response is JSON: { success, message?, data? } or { success:false, error }.
 */
declare(strict_types=1);

require __DIR__ . '/config.php';

/** Columns shared by every record query (scan_history h joined to species s). */
const SELECT_COLUMNS =
    'SELECT h.id, h.species_id, h.confidence, h.top_predictions, h.image_file, h.note,
            h.status, h.archived_at, h.created_at, h.updated_at,
            s.class_index, s.local_name, s.english_name, s.scientific_name';

$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
$action = strtolower(trim((string)($_GET['action'] ?? '')));
$id     = (int)($_GET['id'] ?? 0);

try {
    switch ($method) {
        case 'GET':
            $id > 0 ? show_record($id) : list_records();
            break;

        case 'POST':
            if ($action === 'archive') {
                archive_record($id);
            } elseif ($action === 'restore') {
                restore_record($id);
            } elseif ($action === '' || $action === 'create') {
                create_record();
            } else {
                fail("Unknown action '{$action}'.", 404);
            }
            break;

        case 'PUT':
            $id > 0 ? update_record($id) : fail('Missing id.', 422);
            break;

        case 'DELETE':
            $id > 0 ? delete_record($id) : fail('Missing id.', 422);
            break;

        default:
            fail('Method not allowed.', 405);
    }
} catch (PDOException $e) {
    respond(['success' => false, 'error' => 'Database error: ' . $e->getMessage()], 500);
} catch (Throwable $e) {
    respond(['success' => false, 'error' => 'Server error: ' . $e->getMessage()], 500);
}

/* ============================================================ READ (list) */

function list_records(): void
{
    $status = strtolower((string)($_GET['status'] ?? 'active'));
    if (!in_array($status, ['active', 'archived', 'all'], true)) {
        fail("Field 'status' must be active, archived or all.", 422);
    }

    $search = trim((string)($_GET['search'] ?? ''));
    $limit  = max(1, min(500, (int)($_GET['limit'] ?? 100)));
    $offset = max(0, (int)($_GET['offset'] ?? 0));

    $where  = [];
    $params = [];

    if ($status !== 'all') {
        $where[]  = 'h.status = ?';
        $params[] = $status;
    }
    if ($search !== '') {
        $where[] = '(s.local_name LIKE ? OR s.english_name LIKE ? OR h.note LIKE ?)';
        $like    = '%' . $search . '%';
        $params[] = $like;
        $params[] = $like;
        $params[] = $like;
    }
    $whereSql = $where ? ' WHERE ' . implode(' AND ', $where) : '';
    $from     = ' FROM scan_history h INNER JOIN species s ON s.id = h.species_id' . $whereSql;

    $countStmt = db()->prepare('SELECT COUNT(*)' . $from);
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();

    // $limit and $offset are already cast to int, so inlining them is safe.
    $sql = SELECT_COLUMNS . $from
         . ' ORDER BY h.created_at DESC, h.id DESC'
         . ' LIMIT ' . $limit . ' OFFSET ' . $offset;
    $stmt = db()->prepare($sql);
    $stmt->execute($params);

    $items = array_map('format_record', $stmt->fetchAll());
    ok(['items' => $items, 'total' => $total, 'limit' => $limit, 'offset' => $offset]);
}

/* ============================================================= READ (one) */

function show_record(int $id): void
{
    $record = fetch_record($id);
    if ($record === null) {
        fail('Scan not found.', 404);
    }
    ok($record);
}

/* =============================================================== CREATE */

function create_record(): void
{
    $input = request_body();

    $speciesId  = resolve_species($input);
    $confidence = float_field($input, 'confidence', 0.0, 100.0);
    $note       = text_field($input, 'note', 255);
    $predictions = parse_predictions($input['top_predictions'] ?? null);
    $imageFile  = store_image($input);

    $stmt = db()->prepare(
        "INSERT INTO scan_history (species_id, confidence, top_predictions, image_file, note, status)
         VALUES (?, ?, ?, ?, ?, 'active')"
    );
    $stmt->execute([$speciesId, $confidence, $predictions, $imageFile, $note]);

    $id = (int)db()->lastInsertId();
    ok(fetch_record($id), 'Scan saved to history.');
}

/* =============================================================== UPDATE */

function update_record(int $id): void
{
    if (fetch_record($id) === null) {
        fail('Scan not found.', 404);
    }

    $input = request_body();
    if ($input === []) {
        fail('Nothing to update.', 422);
    }

    $sets   = [];
    $params = [];

    if (array_key_exists('note', $input)) {
        $sets[]  = 'note = ?';
        $params[] = text_field($input, 'note', 255);
    }
    if (array_key_exists('species_id', $input) || array_key_exists('fish_index', $input)
        || array_key_exists('class_index', $input) || array_key_exists('fish_name', $input)) {
        $sets[]  = 'species_id = ?';
        $params[] = resolve_species($input);
    }
    if (array_key_exists('confidence', $input)) {
        $sets[]  = 'confidence = ?';
        $params[] = float_field($input, 'confidence', 0.0, 100.0);
    }
    if (array_key_exists('top_predictions', $input)) {
        $sets[]  = 'top_predictions = ?';
        $params[] = parse_predictions($input['top_predictions']);
    }

    if ($sets === []) {
        fail('No valid fields to update.', 422);
    }

    $params[] = $id;
    $stmt = db()->prepare('UPDATE scan_history SET ' . implode(', ', $sets) . ' WHERE id = ?');
    $stmt->execute($params);

    ok(fetch_record($id), 'Scan updated.');
}

/* ============================================================== ARCHIVE */

function archive_record(int $id): void
{
    if (fetch_record($id) === null) {
        fail('Scan not found.', 404);
    }
    $stmt = db()->prepare(
        "UPDATE scan_history SET status = 'archived', archived_at = NOW()
          WHERE id = ? AND status = 'active'"
    );
    $stmt->execute([$id]);
    if ($stmt->rowCount() === 0) {
        fail('Scan is already archived.', 409);
    }
    ok(fetch_record($id), 'Scan archived.');
}

function restore_record(int $id): void
{
    if (fetch_record($id) === null) {
        fail('Scan not found.', 404);
    }
    $stmt = db()->prepare(
        "UPDATE scan_history SET status = 'active', archived_at = NULL
          WHERE id = ? AND status = 'archived'"
    );
    $stmt->execute([$id]);
    if ($stmt->rowCount() === 0) {
        fail('Scan is not archived.', 409);
    }
    ok(fetch_record($id), 'Scan restored.');
}

/* ================================================================ DELETE */

function delete_record(int $id): void
{
    $row = db()->prepare('SELECT image_file FROM scan_history WHERE id = ?');
    $row->execute([$id]);
    $record = $row->fetch();
    if ($record === false) {
        fail('Scan not found.', 404);
    }

    $stmt = db()->prepare('DELETE FROM scan_history WHERE id = ?');
    $stmt->execute([$id]);

    $file = $record['image_file'] ?? null;
    if ($file !== null && $file !== '') {
        @unlink(UPLOAD_DIR . '/' . basename((string)$file));   // best effort
    }

    ok(['id' => $id], 'Scan deleted permanently.');
}

/* =============================================================== helpers */

/** Fetch one record (joined with species) as API output, or null. */
function fetch_record(int $id): ?array
{
    $stmt = db()->prepare(SELECT_COLUMNS .
        ' FROM scan_history h INNER JOIN species s ON s.id = h.species_id WHERE h.id = ?');
    $stmt->execute([$id]);
    $row = $stmt->fetch();

    return $row === false ? null : format_record($row);
}

/** Turn a database row into the JSON shape the app expects. */
function format_record(array $row): array
{
    $predictions = null;
    if (!empty($row['top_predictions'])) {
        $decoded = json_decode((string)$row['top_predictions'], true);
        if (is_array($decoded)) {
            $predictions = $decoded;
        }
    }
    $imageFile = $row['image_file'] ?? null;
    unset($row['image_file'], $row['top_predictions']);

    return [
        'id'              => (int)$row['id'],
        'species_id'      => (int)$row['species_id'],
        'class_index'     => (int)$row['class_index'],
        'local_name'      => (string)$row['local_name'],
        'english_name'    => (string)$row['english_name'],
        'scientific_name' => (string)$row['scientific_name'],
        'confidence'      => (float)$row['confidence'],
        'top_predictions' => $predictions,
        'image_url'       => image_url($imageFile === null ? null : (string)$imageFile),
        'note'            => $row['note'] === null ? null : (string)$row['note'],
        'status'          => (string)$row['status'],
        'archived_at'     => $row['archived_at'],
        'created_at'      => (string)$row['created_at'],
        'updated_at'      => (string)$row['updated_at'],
    ];
}

/** Accept species_id, fish_index (labels.txt order) or fish_name. */
function resolve_species(array $input): int
{
    $pdo = db();

    if (array_key_exists('species_id', $input) && $input['species_id'] !== '' && $input['species_id'] !== null) {
        $id = (int)$input['species_id'];
        $stmt = $pdo->prepare('SELECT id FROM species WHERE id = ?');
        $stmt->execute([$id]);
        if ($stmt->fetch() === false) {
            fail('Unknown species_id.', 422);
        }
        return $id;
    }

    $indexKey = null;
    foreach (['fish_index', 'class_index'] as $key) {
        if (array_key_exists($key, $input) && $input[$key] !== '' && $input[$key] !== null) {
            $indexKey = $key;
            break;
        }
    }
    if ($indexKey !== null) {
        $index = int_field($input, $indexKey, 0, 9);
        $stmt = $pdo->prepare('SELECT id FROM species WHERE class_index = ?');
        $stmt->execute([$index]);
        $row = $stmt->fetch();
        if ($row === false) {
            fail('No species with that class_index.', 422);
        }
        return (int)$row['id'];
    }

    foreach (['fish_name', 'local_name'] as $key) {
        if (array_key_exists($key, $input) && trim((string)$input[$key]) !== '') {
            $stmt = $pdo->prepare('SELECT id FROM species WHERE local_name = ?');
            $stmt->execute([trim((string)$input[$key])]);
            $row = $stmt->fetch();
            if ($row === false) {
                fail('Unknown fish_name: ' . trim((string)$input[$key]), 422);
            }
            return (int)$row['id'];
        }
    }

    fail('Provide species_id, fish_index or fish_name.', 422);
}

/** Validate/normalise the runner-up predictions payload into a JSON string. */
function parse_predictions(mixed $value): ?string
{
    if ($value === null || $value === '') {
        return null;
    }
    if (is_string($value)) {
        $decoded = json_decode($value, true);
        if (!is_array($decoded)) {
            fail('top_predictions must be valid JSON.', 422);
        }
        $value = $decoded;
    }
    if (!is_array($value)) {
        fail('top_predictions must be an array.', 422);
    }
    $encoded = json_encode($value, JSON_UNESCAPED_UNICODE);
    if ($encoded === false) {
        fail('top_predictions could not be encoded.', 422);
    }
    return $encoded;
}

/* ------------------------------------------------------- image handling */

/** Accept an uploaded file (multipart) or a base64 data URI, return the stored file name. */
function store_image(array $input): ?string
{
    if (!empty($_FILES['image']) && is_array($_FILES['image'])) {
        return save_uploaded_file($_FILES['image']);
    }

    $raw = $input['image_base64'] ?? null;
    if ($raw === null || $raw === '') {
        return null;
    }
    $raw = (string)$raw;
    if (preg_match('/^data:image\/[a-zA-Z0-9.+-]+;base64,/', $raw, $m)) {
        $raw = substr($raw, strlen($m[0]));
    }
    $bytes = base64_decode($raw, true);
    if ($bytes === false) {
        fail('image_base64 is not valid base64.', 422);
    }
    return write_image_bytes($bytes);
}

function save_uploaded_file(array $file): string
{
    $error = (int)($file['error'] ?? UPLOAD_ERR_NO_FILE);
    if ($error !== UPLOAD_ERR_OK) {
        fail('Image upload failed (PHP error code ' . $error . ').', 422);
    }
    if ((int)($file['size'] ?? 0) > MAX_IMAGE_BYTES) {
        fail('Image is larger than 5 MB.', 413);
    }
    $bytes = file_get_contents((string)$file['tmp_name']);
    if ($bytes === false) {
        fail('Could not read the uploaded image.', 500);
    }
    return write_image_bytes($bytes);
}

function write_image_bytes(string $bytes): string
{
    if (strlen($bytes) > MAX_IMAGE_BYTES) {
        fail('Image is larger than 5 MB.', 413);
    }

    $mime = detect_image_mime($bytes);
    if ($mime === null) {
        fail('Unsupported image type. Use JPEG, PNG or WebP.', 422);
    }

    if (!is_dir(UPLOAD_DIR) && !@mkdir(UPLOAD_DIR, 0755, true) && !is_dir(UPLOAD_DIR)) {
        fail('Could not create api/uploads.', 500);
    }
    if (!is_writable(UPLOAD_DIR)) {
        fail('The api/uploads folder is not writable.', 500);
    }

    $name = bin2hex(random_bytes(16)) . '.' . ALLOWED_IMAGE_MIME[$mime];
    if (file_put_contents(UPLOAD_DIR . '/' . $name, $bytes) === false) {
        fail('Could not store the image.', 500);
    }
    return $name;
}

/** Identify the image from its magic bytes (no trust in client-supplied types). */
function detect_image_mime(string $bytes): ?string
{
    if (str_starts_with($bytes, "\xFF\xD8\xFF")) {
        return 'image/jpeg';
    }
    if (str_starts_with($bytes, "\x89PNG\r\n\x1A\n")) {
        return 'image/png';
    }
    if (str_starts_with($bytes, 'RIFF') && substr($bytes, 8, 4) === 'WEBP') {
        return 'image/webp';
    }
    return null;
}
