// End-to-end tests for the FishScan PHP API.
// Start Apache + MySQL in XAMPP, import database/fishscan_db.sql, then:
//   node database/api_tests.mjs
import { readFileSync } from 'node:fs';

const BASE = 'http://localhost/FishScan/api';
let pass = 0;
let fail = 0;

function check(name, cond, extra = '') {
  if (cond) {
    pass++;
    console.log(`  PASS  ${name}`);
  } else {
    fail++;
    console.log(`  FAIL  ${name} ${extra}`);
  }
}

async function req(path, { method = 'GET', body, headers } = {}) {
  const res = await fetch(BASE + '/' + path, { method, headers, body });
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* non-JSON */
  }
  return { status: res.status, json };
}

const ok = (r) => r.json?.success === true;

// Make the suite self-contained: always have at least one active record.
const seed = await req('history.php', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ fish_index: 0, confidence: 90, note: 'Automated test seed' }),
});
if (!ok(seed)) {
  console.error('Could not seed test data:', seed.json);
  process.exit(1);
}
const seedId = seed.json.data.id;

// ---- READ: lists ------------------------------------------------------------
console.log('\nREAD');
{
  const active = await req('history.php?status=active');
  check('list active returns items', ok(active) && Array.isArray(active.json.data.items));
  check('active list has total', typeof active.json.data.total === 'number');
  check('records carry joined species name', !!active.json.data.items[0]?.local_name);
  check('no server path leaks (image_file absent)', !('image_file' in active.json.data.items[0]));

  const archived = await req('history.php?status=archived');
  check('list archived', ok(archived) && archived.json.data.items.every((i) => i.status === 'archived'));

  const all = await req('history.php?status=all');
  check('list all', ok(all) && all.json.data.total >= active.json.data.total + archived.json.data.total);

  const one = await req(`history.php?id=${seedId}`);
  check('read one', ok(one) && one.json.data.local_name === 'Bangus');

  const missing = await req('history.php?id=999999');
  check('read missing -> 404', missing.status === 404 && missing.json.success === false);

  const bad = await req('history.php?status=bogus');
  check('bad status -> 422', bad.status === 422);

  const search = await req('history.php?search=Bangus&status=all');
  check('search filters', ok(search) && search.json.data.items.every((i) => /bangus/i.test(i.local_name + (i.note ?? ''))));
}

// ---- CREATE (JSON, no image) ------------------------------------------------
let createdId;
console.log('\nCREATE (JSON)');
{
  const r = await req('history.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fish_index: 7,
      confidence: 81.5,
      top_predictions: [
        { index: 6, probability: 0.12 },
        { index: 2, probability: 0.04 },
      ],
      note: 'API test record',
    }),
  });
  check('create returns record', ok(r) && r.json.data?.id > 0);
  createdId = r.json.data?.id;
  check('species resolved from fish_index', r.json.data?.class_index === 7 && r.json.data?.local_name === 'Tulingan');
  check('confidence stored as percent', r.json.data?.confidence === 81.5);
  check('top_predictions decoded to array', Array.isArray(r.json.data?.top_predictions));
  check('no image -> image_url null', r.json.data?.image_url === null);
  check('new record is active', r.json.data?.status === 'active');
}

console.log('\nCREATE (multipart + image)');
let uploadedId;
let uploadedFile;
{
  const png = readFileSync(new URL('../assets/icon.png', import.meta.url));
  const form = new FormData();
  form.append('fish_index', '9');
  form.append('confidence', '92.25');
  form.append('top_predictions', JSON.stringify([{ index: 1, probability: 0.05 }]));
  form.append('note', 'Uploaded with image');
  form.append('image', new Blob([png], { type: 'image/png' }), 'scan.png');

  const r = await req('history.php', { method: 'POST', body: form });
  check('create with image', ok(r));
  uploadedId = r.json.data?.id;
  check('image_url points at uploads/', /\/FishScan\/api\/uploads\/[0-9a-f]{32}\.png$/.test(r.json.data?.image_url ?? ''));
  uploadedFile = (r.json.data?.image_url ?? '').split('/').pop();

  const fetched = await fetch(r.json.data?.image_url ?? '');
  check('uploaded image is downloadable', fetched.status === 200 && (await fetched.arrayBuffer()).byteLength === png.byteLength);
}

// ---- UPDATE -----------------------------------------------------------------
console.log('\nCREATE (base64 image — the path the app uses)');
let base64Id;
{
  const png = readFileSync(new URL('../assets/icon.png', import.meta.url));
  const r = await req('history.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fish_index: 0,
      confidence: 55,
      image_base64: 'data:image/png;base64,' + png.toString('base64'),
      note: 'Base64 upload test',
    }),
  });
  check('create with image_base64', ok(r));
  base64Id = r.json.data?.id;
  check('base64 image stored', /\/uploads\/[0-9a-f]{32}\.png$/.test(r.json.data?.image_url ?? ''));
}

console.log('\nUPDATE');
{
  const r = await req(`history.php?id=${createdId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ note: 'Corrected note', fish_index: 8 }),
  });
  check('update note + species', ok(r) && r.json.data.note === 'Corrected note' && r.json.data.class_index === 8);
  check('local_name follows corrected species', r.json.data.local_name === 'Hiwas');

  const cleared = await req(`history.php?id=${createdId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ note: '' }),
  });
  check('empty note clears it', ok(cleared) && cleared.json.data.note === null);

  const bad = await req(`history.php?id=${createdId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ note: 'x', confidence: 500 }),
  });
  check('confidence out of range -> 422', bad.status === 422);

  const missing = await req('history.php?id=999999', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ note: 'x' }),
  });
  check('update missing -> 404', missing.status === 404);
}

// ---- ARCHIVE / RESTORE ------------------------------------------------------
console.log('\nARCHIVE / RESTORE');
{
  const a = await req(`history.php?action=archive&id=${createdId}`, { method: 'POST' });
  check('archive', ok(a) && a.json.data.status === 'archived' && a.json.data.archived_at !== null);

  const again = await req(`history.php?action=archive&id=${createdId}`, { method: 'POST' });
  check('double archive -> 409', again.status === 409);

  const gone = await req('history.php?status=active');
  check('archived row left the active list', !gone.json.data.items.some((i) => i.id === createdId));

  const r2 = await req(`history.php?action=restore&id=${createdId}`, { method: 'POST' });
  check('restore', ok(r2) && r2.json.data.status === 'active' && r2.json.data.archived_at === null);

  const notArchived = await req(`history.php?action=restore&id=${createdId}`, { method: 'POST' });
  check('restore an active row -> 409', notArchived.status === 409);

  const badAction = await req(`history.php?action=frobnicate&id=${createdId}`, { method: 'POST' });
  check('unknown action -> 404', badAction.status === 404);
}

// ---- DELETE -----------------------------------------------------------------
console.log('\nDELETE');
{
  const r = await req(`history.php?id=${uploadedId}`, { method: 'DELETE' });
  check('delete', ok(r) && r.json.data.id === uploadedId);

  const img = await fetch(`${BASE}/uploads/${uploadedFile}`);
  check('stored image removed with the row', img.status !== 200);

  const again = await req(`history.php?id=${uploadedId}`, { method: 'DELETE' });
  check('delete missing -> 404', again.status === 404);
}

// ---- leftovers --------------------------------------------------------------
console.log('\nCLEANUP');
{
  const r = await req(`history.php?id=${createdId}`, { method: 'DELETE' });
  check('cleanup temp record', ok(r));
  const s = await req(`history.php?id=${seedId}`, { method: 'DELETE' });
  check('cleanup seed record', ok(s));
  const b = await req(`history.php?id=${base64Id}`, { method: 'DELETE' });
  check('cleanup base64 record', ok(b));
}

console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail === 0 ? 0 : 1);
