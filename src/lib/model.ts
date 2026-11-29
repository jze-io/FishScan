import * as tf from '@tensorflow/tfjs';
import { bundleResourceIO } from '@tensorflow/tfjs-react-native';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as jpeg from 'jpeg-js';
import { Platform } from 'react-native';

import modelJsonAsset from '../../assets/model/model.json';
import modelWeightsAsset from '../../assets/model/group1-shard1of1.bin';

import { base64ToBytes } from './base64';

/** The model was trained on 224×224×3 float32 inputs. */
export const INPUT_SIZE = 224;

export type Prediction = {
  /** Class index in labels.txt order. */
  index: number;
  /** Softmax probability, 0..1. */
  probability: number;
};

export type ClassificationResult = {
  predictions: Prediction[];
  /**
   * Small JPEG of the same photo, already decoded in memory. The result
   * screen uploads this instead of re-opening the camera cache file, which
   * can fail on Android (OOM / cleaned cache) after the camera screen closes.
   */
  thumbnailBase64?: string;
};

/** Pixel rectangle to keep (in source-image coordinates). */
export type CropRect = {
  originX: number;
  originY: number;
  width: number;
  height: number;
};

let modelPromise: Promise<tf.GraphModel> | null = null;

function ensureModel(): Promise<tf.GraphModel> {
  if (modelPromise == null) {
    modelPromise = (async () => {
      try {
        // Google Android emulator images can stall on the first WebGL inference.
        if (Platform.OS === 'android' && Platform.constants.Model.startsWith('sdk_gphone')) {
          await tf.setBackend('cpu');
        }
        await tf.ready();
      } catch {
        // The GPU (rn-webgl) backend could not start — fall back to plain CPU.
        await tf.setBackend('cpu');
        await tf.ready();
      }

      const modelJSON = modelJsonAsset as unknown as tf.io.ModelJSON;
      return tf.loadGraphModel(bundleResourceIO(modelJSON, modelWeightsAsset));
    })();
  }
  return modelPromise;
}

/**
 * Start loading the model as early as possible.
 * Errors are swallowed here and reported when the model is actually used.
 */
export function prewarmModel(): void {
  void ensureModel().catch(() => {});
}

/** Resolve once the model is loaded (or rejects if loading failed). */
export async function getModel(): Promise<tf.GraphModel> {
  return ensureModel();
}

/** Name of the tfjs backend in use — "rn-webgl" on the GPU, "cpu" otherwise. */
export function getBackendName(): string {
  return tf.getBackend() ?? 'initializing';
}

/**
 * Classify a photo.
 *
 * Pipeline: native resize to 224×224 → JPEG → JS decode → normalise to
 * [-1, 1] (the preprocessing the model was trained with) → inference.
 * Returns probabilities sorted from most to least likely.
 */
export async function classifyImage(uri: string, crop?: CropRect): Promise<ClassificationResult> {
  const model = await ensureModel();

  const context = ImageManipulator.manipulate(uri);
  // Keep only what the user framed — far less background for the model.
  if (crop) context.crop(crop);
  context.resize({ width: INPUT_SIZE, height: INPUT_SIZE });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({
    format: SaveFormat.JPEG,
    compress: 1,
    base64: true,
  });

  if (saved.base64 == null || saved.base64.length === 0) {
    throw new Error('The selected photo could not be read.');
  }

  const decoded = jpeg.decode(base64ToBytes(saved.base64), {
    useTArray: true,
    formatAsRGBA: false,
    tolerantDecoding: true,
  });

  const pixelCount = INPUT_SIZE * INPUT_SIZE * 3;
  if (decoded.data.length < pixelCount) {
    throw new Error('The selected photo could not be decoded.');
  }

  const input = new Float32Array(pixelCount);
  for (let i = 0; i < pixelCount; i++) {
    input[i] = decoded.data[i] / 127.5 - 1;
  }

  // The model signature expects a batched input: [1, 224, 224, 3].
  const tensor = tf.tensor4d(input, [1, INPUT_SIZE, INPUT_SIZE, 3]);
  // The model has exactly one input and one output, so predict() returns a
  // plain Tensor rather than an array or a name → tensor map.
  const raw = model.predict(tensor);
  const output = (Array.isArray(raw) ? raw[0] : raw) as tf.Tensor;

  let predictions: Prediction[];
  try {
    const values = await output.data();
    predictions = Array.from(values)
      .map((probability, index) => ({ index, probability }))
      .sort((a, b) => b.probability - a.probability);
  } finally {
    tensor.dispose();
    output.dispose();
  }

  // Best effort: a thumbnail failure must never break a successful scan.
  let thumbnailBase64: string | undefined;
  try {
    context.reset();
    if (crop) context.crop(crop);
    context.resize({ width: 640 });
    const thumb = await context.renderAsync();
    const savedThumb = await thumb.saveAsync({
      format: SaveFormat.JPEG,
      compress: 0.7,
      base64: true,
    });
    thumbnailBase64 = savedThumb.base64;
  } catch {
    // The scan itself is already valid; history can fall back to the file URI.
  }

  return { predictions, thumbnailBase64 };
}
