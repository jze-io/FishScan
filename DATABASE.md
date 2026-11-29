# FishScan — scan history database

The app classifies fish **on-device** (TensorFlow.js in Expo Go). This optional backend stores the
results so you can view, edit, archive and delete them. It runs on **XAMPP** (Apache + PHP 8.1 +
MariaDB 10.4) and lives inside this project folder:

```
database/fishscan_db.sql   schema + 10 species + 3 sample rows
api/config.php             DB connection (PDO), CORS, JSON helpers
api/history.php            CRUD + archive/restore router
api/uploads/               scanned photo thumbnails (PHP execution disabled via .htaccess)
src/lib/api.ts             RN client used by the app
src/app/history.tsx        History screen (Active / Archived tabs)
```

---

## 1. Setup (one time)

1. Open the **XAMPP Control Panel** and start **Apache** and **MySQL**.
2. Import the schema:
   - phpMyAdmin → `http://localhost/phpmyadmin` → **Import** → choose `database/fishscan_db.sql`
     → **Go**, **or**
   - terminal: `C:\xampp\mysql\bin\mysql.exe -u root < database/fishscan_db.sql`
3. Check the API in a browser: `http://localhost/FishScan/api/history.php?status=all`.
   You should see JSON with `"success": true` and the 3 sample records.
4. Set the phone-facing URL in `app.json`:

   ```json
   "extra": { "apiBaseUrl": "http://192.168.254.105/FishScan/api" }
   ```

   Use **your PC's Wi-Fi IPv4 address** (`ipconfig` → IPv4 Address), *not* `localhost` — from a
   phone, `localhost` means the phone itself. The phone and PC must be on the same Wi-Fi, and
   Windows Firewall must allow Apache (port 80) on **Private networks**.
5. Restart `npx expo start` so `app.json` changes are picked up, then open the app and tap the
   clock icon (or **View scan history** on the home screen).

> The SQL script contains `DROP TABLE IF EXISTS`. Re-importing it **wipes existing scan history**.
> Remove those two lines to keep your data.

---

## 2. Data model

| Table | Purpose |
|-------|---------|
| `species` | The 10 reference species. `class_index` (0–9) matches `assets/labels.txt`. |
| `scan_history` | One row per scan: species, confidence %, top predictions JSON, uploaded image file name, note, and `status` (`active` / `archived`). |

`scan_history.species_id` → `species.id` (foreign key, `ON UPDATE CASCADE ON DELETE RESTRICT`).
Indexes: `(status, created_at)` and `(species_id)`. Timestamps are `created_at` / `updated_at`
(automatic), plus `archived_at` for soft-deleted rows.

---

## 3. API endpoints

Base: `http://<PC-IP>/FishScan/api/history.php`

| Action | Request | Notes |
|--------|---------|-------|
| **Create** | `POST history.php` | JSON body or `multipart/form-data`. Accepts `fish_index` (0–9), `species_id` or `fish_name`, `confidence` (0–100), `top_predictions` (JSON array), `note`, and `image` file / `image_base64`. |
| **Read list** | `GET history.php?status=active` | `status` = `active` (default), `archived`, or `all`. Optional `search`, `limit` (max 500), `offset`. |
| **Read one** | `GET history.php?id=1` | — |
| **Update** | `PUT history.php?id=1` | JSON with any of `note` (empty clears it), `fish_index` / `species_id` / `fish_name`, `confidence`, `top_predictions`. |
| **Archive** | `POST history.php?action=archive&id=1` | Soft delete: keeps the row, sets `status='archived'` and `archived_at`. |
| **Restore** | `POST history.php?action=restore&id=1` | Back to `active`, clears `archived_at`. |
| **Delete** | `DELETE history.php?id=1` | Permanent; also removes the stored image from `api/uploads/`. |

Every response is JSON:

```json
{ "success": true, "message": "Scan saved to history.", "data": { "id": 4, "local_name": "Bangus", "confidence": 96.4, "status": "active", "image_url": "http://192.168.254.105/FishScan/api/uploads/…jpg" } }
{ "success": false, "error": "Scan not found." }
```

HTTP status codes: `200` OK, `404` not found / unknown action, `409` already archived / not
archived, `422` invalid input, `413` image too large, `405` wrong method, `500` database error.

Examples:

```bash
curl "http://192.168.254.105/FishScan/api/history.php?status=archived"
curl -X POST "http://192.168.254.105/FishScan/api/history.php?action=archive&id=4"
curl -X DELETE "http://192.168.254.105/FishScan/api/history.php?id=4"
```

---

## 4. How the app uses it

* `result.tsx` automatically saves each classification once. The 640 px JPEG is produced from the
  **same image decode used for inference** and uploaded as `image_base64` — the camera cache file
  is never re-opened (that second decode was the cause of Android "Loading bitmap failed"). If that
  upload fails it retries with the original photo, then falls back to saving the record without an
  image (*Saved — photo could not be attached*) — a scan is never lost because of a photo issue.
  If the server is off, it shows the error instead — the app still works.
* `history.tsx` has **Active scans** and **Archived** tabs, pull-to-refresh, and per-row buttons:
  **Edit** (correct the species and/or add a note), **Archive** / **Restore**, and **Delete**
  (with confirmation).
* Images are served back via `image_url`, built from the request host, so the phone always gets
  a URL it can reach.

---

## 5. Verify the backend

A self-contained test script exercises all 34 cases (list, create with/without image, update,
validation errors, archive, restore, delete and file cleanup):

```bash
node database/api_tests.mjs
```

Requires Apache + MySQL running and the schema imported.

---

## 6. Troubleshooting

| Symptom | Fix |
|---------|-----|
| App: *Network request failed* / *Could not reach the server* | Wrong `apiBaseUrl`, phone not on same Wi-Fi, Apache stopped, or Windows Firewall blocking port 80. |
| Browser `localhost` works but phone does not | You used `localhost` in `app.json`; change it to the PC's LAN IP. |
| API: *Database connection failed* | MySQL stopped, or the SQL file was not imported. |
| API: *The api/uploads folder is not writable* | Give the XAMPP Apache process write permission on `api\uploads`. |
| Thumbnail missing in History | Check that `api/uploads/.htaccess` is being read (XAMPP needs `AllowOverride All`) and that the file still exists. |
| Release build cannot reach `http://` | Expo Go permits cleartext HTTP; a standalone Android build needs HTTPS or `usesCleartextTraffic`. |
