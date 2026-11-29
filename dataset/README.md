# FishScan training dataset

**10 classes × 1,000 images = 10,000 JPEGs, all 224×224 px** (Teachable Machine's input size).
Total size ≈ 141 MB. Folder names match `assets/labels.txt` exactly.

```
dataset/
  train/
    Bangus/img_0001.jpg … img_1000.jpg
    Dalagang bukid/ ...
    ... (10 folders)
  preview.jpg        contact sheet of the first 8 images per class
  stats.json         real vs augmented counts per class
  sources.json       iNaturalist source URL, attribution and license per image
  build_dataset.py   reproducible builder (Pillow + iNaturalist API)
```

## Where the images came from

1. Your original `ph_fish_dataset` folder (2,217 photos; duplicates removed, <150 px skipped).
2. iNaturalist research/casual-grade observations, matched by **exact scientific name / taxon ID**
   (`sources.json` has every observation URL, photographer attribution and license — mostly CC).
3. Deterministic light augmentation (flip, ±8° rotation, brightness/contrast, slight zoom) only to
   top weak classes up to 1,000.

| Class | Real images | Augmented |
|---|---:|---:|
| Bangus | 999 | 1 |
| Dalagang bukid | 970 | 30 |
| Barilis | 1000 | 0 |
| Tilapia | 1000 | 0 |
| Tulingan | 732 | 268 |
| Pakol | 693 | 307 |
| Tulay | 361 | 639 |
| Hiwas | 264 | 736 |
| Bilong-bilong | 169 | 831 |
| **Budboron** | **96** | **904** |

## ⚠️ Important quality warning

Look at `preview.jpg`: a lot of the **original** images show a **pile of many fish**, not one fish.
A classifier trained on those learns "market pile" rather than species shape — this is probably a
**bigger cause of poor accuracy than the old class imbalance**. The iNaturalist photos are mostly
single specimens, but your originals are written first, so each folder starts with pile images.

Recommendation for the best model:
- Prefer a curated set of **single, whole fish** per image.
- For Budboron / Bilong-bilong / Hiwas, almost all images are augmented from <100 real photos —
  the model will overfit. Taking 20–30 fresh photos of each of these species yourself will help
  more than thousands of augmented copies.

## Train in Teachable Machine

1. Go to <https://teachablemachine.withgoogle.com/train/image> → **Image Project** → **Standard image model**.
2. Create the 10 classes with the exact names in `assets/labels.txt` and upload each folder
   (or drag the folder in). Keep the order: 0 Bangus … 9 Tilapia.
3. Train (10k images may take a while in the browser), then **Export Model → TensorFlow Lite →
   Floating point** (NOT quantized — the current converter expects float32).
4. Replace `model_unquant.tflite` + `labels.txt` in your dataset folder and tell me — I can convert
   the new TFLite to the TFJS graph model the Expo Go app loads (`assets/model/`).

## Rebuild

```bash
# requires Pillow
python dataset/build_dataset.py
```

Downloads are cached in `%TEMP%/opencode/fish_dataset_cache`, so reruns are fast.

> Licence note: iNaturalist photos are attributed in `sources.json`. If you publish the app or the
> dataset, keep that attribution (many are CC BY / CC BY-NC).
