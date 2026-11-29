# FishScan

An Expo (React Native) app for Android that identifies **10 common Philippine market fish from a
photo**, then shows the species' description, scientific name, nutrients, health benefits — and
who should avoid eating it.

Classification runs entirely **on-device in Expo Go** (no native TFLite module, no dev build).
Scan history is optional and is stored in a small **XAMPP (PHP + MariaDB) backend** in `api/` —
see [DATABASE.md](DATABASE.md).

## Branding, splash screen & visual design

The app now uses your FishScan logo (`assets/brand/logo.png`) throughout. The design system lives in
`src/theme.ts` (logo-derived navy `#283840` + amber `#F8A048`, type scale, radii, elevation).

* **In Expo Go**, native splash images are not shown (Expo Go displays the app icon instead), so a
  branded in-app loading screen (`src/components/LoadingScreen.tsx`) shows the logo with an animated
  progress bar until the on-device model is ready, then fades into the home screen.
* **In a preview/production build**, the native splash screen uses the logo via the
  `expo-splash-screen` config plugin in `app.json`. The app icon and adaptive icons were also
  regenerated from your logo.

> Expo's own docs note that splash screens must be tested on a release build, not in Expo Go.

## The 10 species

Class order matches `assets/labels.txt` exactly:

| # | Local name | Scientific name | English name |
|---|------------|-----------------|--------------|
| 0 | Bangus | *Chanos chanos* | Milkfish |
| 1 | Dalagang bukid | *Caesio cuning* | Redbelly yellowtail fusilier |
| 2 | Budboron | *Decapterus macrosoma* | Shortfin scad |
| 3 | Pakol | *Pseudobalistes flavimarginatus* | Yellowmargin triggerfish |
| 4 | Tulay | *Selaroides leptolepis* | Yellowstripe scad |
| 5 | Bilong-bilong | *Mene maculata* | Moonfish |
| 6 | Barilis | *Thunnus albacares* | Yellowfin tuna |
| 7 | Tulingan | *Euthynnus affinis* | Mackerel tuna |
| 8 | Hiwas | *Mene maculata* | Moonfish |
| 9 | Tilapia | *Oreochromis niloticus* | Nile tilapia |

Nutrient values are per 100 g raw, edible portion (FishBase, FAO, USDA); the "who should avoid"
guidance follows FDA/EPA fish advice and the Mayo Clinic gout diet. The app shows this
information for education only — it is not medical advice.

## Run it

```bash
npm install            # .npmrc already sets legacy-peer-deps=true
npx expo start         # scan the QR code with Expo Go on your Android phone
```

Other useful commands:

```bash
npx tsc --noEmit       # typecheck
npx expo lint          # lint
npx expo export --platform android   # production JS bundle
```

> `expo-gl`, `react-native-fs` and `@react-native-async-storage/async-storage` are installed
> because `@tensorflow/tfjs-react-native` requires them at bundle time. In Expo Go (development
> mode) the model weights are fetched from the Metro dev server, so the native code paths of
> `react-native-fs` are never executed.

## Scan history (XAMPP)

Start Apache + MySQL, import `database/fishscan_db.sql`, and set the phone-facing URL in
`app.json` → `expo.extra.apiBaseUrl`. See [DATABASE.md](DATABASE.md) for setup, the CRUD + archive
endpoint table, troubleshooting, and a 34-case API test script (`node database/api_tests.mjs`).

## How the model runs in Expo Go

Expo Go cannot load a `.tflite` file, so the Teachable Machine model was converted to a
TensorFlow.js graph model:

```
model_unquant.tflite  →  TF SavedModel  →  assets/model/model.json + group1-shard1of1.bin
        (custom flatbuffer converter)        (tensorflowjs_converter)
```

* **Preprocessing**: images are resized to 224×224 and normalised with `x / 127.5 - 1`
  (range `[-1, 1]`) — determined empirically against the training set (18/20 correct, mean
  confidence 0.934).
* **Loading**: `bundleResourceIO()` (weights file is a Metro asset, so `metro.config.js` adds
  `bin` to `assetExts`).
* **Framing**: the camera screen crops the captured photo to the orange guide frame before
  inference (gallery picks use a centred square crop), so the model mostly sees the fish rather than
  the market background. The photo shown in Result/History is that same cropped JPEG.
* **Backend**: `rn-webgl` via `expo-gl`, with an automatic fall-back to the CPU backend if the
  GPU context cannot be created.
* **Label order**: Teachable Machine exported the new classes **alphabetically** (Bangus, Barilis,
  Bilong-bilong, Budboron, …). The converter appends a permutation so the TFJS model outputs
  probabilities in the app's order (`assets/labels.txt`: Bangus, Dalagang bukid, Budboron, …).
* **Validation**: the new converted model was checked against the new TFLite on 20 images — max
  output difference **3.6e-6** with identical inputs and **20/20 top-1 agreement** through the full
  decode → resize → normalise pipeline.

## Project layout

```
assets/brand/          logo.png — cropped transparent brand mark
assets/model/          model.json + group1-shard1of1.bin (converted TFJS model)
assets/labels.txt      authoritative class index → name mapping
assets/icon.png        app icon generated from your logo (+ adaptive icons, splash-icon.png)
api/                   PHP backend: config.php (DB), history.php (CRUD + archive), uploads/
database/              fishscan_db.sql (schema + sample data), api_tests.mjs (API tests)
src/app/               Expo Router screens
  _layout.tsx          root navigator, preloads the model, history header button
  index.tsx            branded loading transition + home (scan CTA, species grid)
  scan.tsx             camera capture / gallery pick → classify
  result.tsx           confidence meter, top predictions, auto-save to history
  history.tsx          Active/Archived tabs, edit, archive, restore, delete
  fish/[id].tsx        full species profile
src/components/        LoadingScreen.tsx — branded startup screen (works in Expo Go)
src/data/fish.ts       the 10 species records (description, nutrients, benefits, cautions)
src/lib/model.ts       TFJS init, image pipeline, inference
src/lib/base64.ts      dependency-free base64 decoder for the JPEG pipeline
src/lib/api.ts         history API client + thumbnail upload helper
src/theme.ts           design tokens: palette, type scale, spacing, radii, elevation
```

## Known limitations

* **Market names are ambiguous.** Several labels cover more than one species (budboron, barilis,
  tulingan, pakol, tulay), and "hiwas" is used for both moonfish and ponyfish in different
  markets — the training photos for that class contain more than one kind of fish. Each profile
  carries an "About the name" note where this is documented.
* Confidence below 50% is flagged in the result screen; retaking the photo with the whole fish
  visible and good lighting usually helps.
* The app targets Expo Go on Android. A release build (`eas build`) switches
  `bundleResourceIO` to its `react-native-fs` code path, which has not been exercised here.
