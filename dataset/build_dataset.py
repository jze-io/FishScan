"""
Build a balanced, Teachable-Machine-ready FishScan dataset:
  dataset/train/<ClassName>/img_XXXX.jpg   (1000 images per class, 224x224 JPEG)

Sources:
  1. The user's existing "Philippines Fish Dataset" folder
  2. iNaturalist observations (open licenses; attribution in dataset/SOURCES.md)
  3. Deterministic augmentation to top each class up to 1000

Downloads are parallel and cached in a temp folder, so reruns are fast.
Run:  <python> dataset/build_dataset.py
"""

import hashlib
import json
import math
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from io import BytesIO
from pathlib import Path
from urllib.request import Request, urlopen

from PIL import Image, ImageEnhance

# class folder name -> (scientific name, iNaturalist taxon id)
CLASSES = {
    'Bangus': ('Chanos chanos', 55533),
    'Dalagang bukid': ('Caesio cuning', 135225),
    'Budboron': ('Decapterus macrosoma', 194881),
    'Pakol': ('Pseudobalistes flavimarginatus', 196870),
    'Tulay': ('Selaroides leptolepis', 182585),
    'Bilong-bilong': ('Mene maculata', 530351),
    'Barilis': ('Thunnus albacares', 69675),
    'Tulingan': ('Euthynnus affinis', 120615),
    'Hiwas': ('Mene maculata', 530351),
    'Tilapia': ('Oreochromis niloticus', 121324),
}

TARGET = 1000
SIZE = 224
WORKERS = 24
EXISTING = Path('C:/Users/Win11/Downloads/LocalFishSpecies/ph_fish_dataset/Philippines Fish Dataset')
PROJECT = Path('C:/xampp/htdocs/FishScan')
OUT = PROJECT / 'dataset' / 'train'
CACHE = Path('C:/Users/Win11/AppData/Local/Temp/opencode/fish_dataset_cache')
UA = {'User-Agent': 'FishScan-dataset-builder/1.0 (educational app dataset)'}


def api(url):
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers=UA), timeout=30) as response:
                return json.load(response)
        except Exception:
            time.sleep(0.8 * (attempt + 1))
    return None


def download(url):
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers=UA), timeout=30) as response:
                return response.read()
        except Exception:
            time.sleep(0.4 * (attempt + 1))
    return None


def fit_square(image):
    """Centre-crop to a square, then resize to 224x224 (no stretching)."""
    image = image.convert('RGB')
    w, h = image.size
    side = min(w, h)
    left, top = (w - side) // 2, (h - side) // 2
    return image.crop((left, top, left + side, top + side)).resize(
        (SIZE, SIZE), Image.Resampling.LANCZOS
    )


def collect_inat(sci, taxon_id, wanted, cache_dir):
    """Return [(bytes, source_url, attribution, license)] from iNaturalist."""
    metadata, seen_ids = [], set()
    need_meta = int(wanted * 1.35)  # leave room for failed downloads

    for grade in ('research', 'any'):
        if len(metadata) >= need_meta:
            break
        for page in range(1, 11):
            if len(metadata) >= need_meta:
                break
            url = (
                f'https://api.inaturalist.org/v1/observations?taxon_id={taxon_id}'
                f'&photos=true&quality_grade={grade}&per_page=50&page={page}'
                '&order_by=created_at&order=desc'
            )
            data = api(url)
            if not data:
                break
            rows = data.get('results', [])
            if not rows:
                break
            for obs in rows:
                for photo in obs.get('photos', [])[:2]:
                    pid = photo.get('id')
                    if not pid or pid in seen_ids:
                        continue
                    seen_ids.add(pid)
                    metadata.append(
                        (
                            pid,
                            (photo.get('url') or '').replace('/square.', '/medium.'),
                            f"https://www.inaturalist.org/observations/{obs['id']}",
                            photo.get('attribution') or 'iNaturalist contributor',
                            photo.get('license_code') or 'unknown',
                        )
                    )
                    if len(metadata) >= need_meta:
                        break
                if len(metadata) >= need_meta:
                    break

    def fetch(item):
        pid, url, src, attribution, license_code = item
        cached = cache_dir / f'{pid}.jpg'
        if cached.exists():
            raw = cached.read_bytes()
        else:
            raw = download(url)
            if raw:
                cached.write_bytes(raw)
        return raw, src, attribution, license_code

    results = []
    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        futures = [pool.submit(fetch, item) for item in metadata]
        for future in as_completed(futures):
            raw, src, attribution, license_code = future.result()
            if not raw:
                continue
            try:
                with Image.open(BytesIO(raw)) as check:
                    if min(check.size) < 150:
                        continue
            except Exception:
                continue
            results.append((raw, src, attribution, license_code))
            if len(results) % 250 == 0:
                print(f'    ... {sci}: {len(results)} photos', flush=True)
            if len(results) >= wanted:
                break
        for future in futures:
            future.cancel()
    return results[:wanted]


def augment(image, variant):
    """Deterministic light transforms — real photos stay the dominant source."""
    if variant & 1:
        image = image.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    if variant & 2:
        degrees = 8 if (variant >> 1) % 2 else -8
        image = image.rotate(degrees, resample=Image.Resampling.BICUBIC, expand=False, fillcolor='white')
    if variant & 4:
        image = ImageEnhance.Brightness(image).enhance(1.12)
    if variant & 8:
        image = ImageEnhance.Contrast(image).enhance(1.1)
    if variant & 16:
        w, h = image.size
        crop = int(min(w, h) * 0.08)
        image = image.crop((crop, crop, w - crop, h - crop)).resize((w, h), Image.Resampling.LANCZOS)
    return image


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    CACHE.mkdir(parents=True, exist_ok=True)
    stats = {}
    sources = {}

    for class_name, (sci, taxon_id) in CLASSES.items():
        folder = OUT / class_name
        folder.mkdir(parents=True, exist_ok=True)
        cache_dir = CACHE / class_name.replace(' ', '_')
        cache_dir.mkdir(parents=True, exist_ok=True)

        # --- real images: existing dataset -----------------------------------
        bases, hashes = [], set()
        source_dir = EXISTING / class_name
        if source_dir.is_dir():
            for path in sorted(source_dir.rglob('*')):
                if not path.is_file():
                    continue
                try:
                    digest = hashlib.md5(path.read_bytes()).hexdigest()
                except Exception:
                    continue
                if digest in hashes:
                    continue
                try:
                    with Image.open(path) as im:
                        if min(im.size) < 150:
                            continue
                        bases.append(fit_square(im))
                        hashes.add(digest)
                except Exception:
                    continue

        # --- real images: iNaturalist -----------------------------------------
        need_web = max(0, TARGET - len(bases))
        manifest = []
        if need_web:
            for raw, src, attribution, license_code in collect_inat(sci, taxon_id, need_web, cache_dir):
                digest = hashlib.md5(raw).hexdigest()
                if digest in hashes:
                    continue
                hashes.add(digest)
                try:
                    with Image.open(BytesIO(raw)) as im:
                        bases.append(fit_square(im))
                except Exception:
                    continue
                manifest.append({'source': src, 'attribution': attribution, 'license': license_code})

        real_count = len(bases)
        augmented = 0
        variant = 0
        while len(bases) < TARGET and real_count > 0:
            base = bases[len(bases) % real_count]
            bases.append(augment(base, variant % 32))
            variant += 1
            augmented += 1

        # --- write 224x224 JPEGs ---------------------------------------------
        for old in folder.glob('*.jpg'):
            old.unlink()
        for idx, image in enumerate(bases[:TARGET], start=1):
            image.save(folder / f'img_{idx:04d}.jpg', 'JPEG', quality=88, optimize=True)

        stats[class_name] = {
            'target': TARGET,
            'real_images': real_count,
            'inat_images': len(manifest),
            'augmented_images': augmented,
            'written': min(len(bases), TARGET),
        }
        sources[class_name] = manifest
        print(f'{class_name:16s} real={real_count:4d}  augmented={augmented:4d}  total={min(len(bases), TARGET)}', flush=True)

    report = {
        'image_size': SIZE,
        'target_per_class': TARGET,
        'classes': stats,
    }
    (PROJECT / 'dataset' / 'stats.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    (PROJECT / 'dataset' / 'sources.json').write_text(
        json.dumps(sources, indent=2, ensure_ascii=False), encoding='utf-8'
    )
    print('\nDone — stats.json + sources.json written.')


if __name__ == '__main__':
    main()
