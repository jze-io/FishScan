import { useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { router, useIsFocused } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import logoAsset from '../../assets/brand/logo.png';
import { classifyImage, type CropRect } from '../lib/model';
import { setPendingThumbnail } from '../lib/pendingThumbnail';
import { colors, radius, shadow, spacing, typography } from '../theme';

type ScanPhase = 'idle' | 'capturing' | 'picking' | 'classifying';

export default function ScanScreen() {
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  const { width: screenW, height: screenH } = useWindowDimensions();
  // The on-screen frame is the exact region sent to the model.
  const frameWidth = screenW * 0.8;
  const frameHeight = Math.min(250, screenH * 0.32);
  const frameLeft = (screenW - frameWidth) / 2;
  const frameTop = screenH * 0.22 + 36; // label + gap above the frame
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const scanning = useRef(false);
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const [cameraReady, setCameraReady] = useState(false);
  const [phase, setPhase] = useState<ScanPhase>('idle');
  const [error, setError] = useState<string | null>(null);

  async function classify(uri: string, crop?: CropRect) {
    setCameraReady(false);
    setPhase('classifying');
    try {
      const { predictions, thumbnailBase64 } = await classifyImage(uri, crop);
      setPendingThumbnail(thumbnailBase64);
      const probabilities = new Array<number>(predictions.length).fill(0);
      for (const prediction of predictions) {
        probabilities[prediction.index] = prediction.probability;
      }
      router.replace({
        pathname: '/result',
        params: { uri, probs: JSON.stringify(probabilities) },
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong while scanning.');
    }
  }

  async function takePicture() {
    if (scanning.current || !cameraReady) return;
    scanning.current = true;
    setPhase('capturing');
    setError(null);
    try {
      const photo = await cameraRef.current?.takePictureAsync({ quality: 0.9 });
      if (!photo?.uri) return;

      // The captured image is scaled to match the preview, so screen → image
      // coordinates are a simple ratio. Only the framed fish is analysed.
      const sx = photo.width / screenW;
      const sy = photo.height / screenH;
      const originX = Math.max(0, Math.min(photo.width - 1, Math.round(frameLeft * sx)));
      const originY = Math.max(0, Math.min(photo.height - 1, Math.round(frameTop * sy)));
      const crop: CropRect = {
        originX,
        originY,
        width: Math.max(1, Math.min(photo.width - originX, Math.round(frameWidth * sx))),
        height: Math.max(1, Math.min(photo.height - originY, Math.round(frameHeight * sy))),
      };
      await classify(photo.uri, crop);
    } catch {
      setError('Could not take a photo. Please try again.');
    } finally {
      scanning.current = false;
      setPhase('idle');
    }
  }

  async function pickFromGallery() {
    if (scanning.current) return;
    scanning.current = true;
    setCameraReady(false);
    setPhase('picking');
    setError(null);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        // The model pipeline crops and encodes the image after selection.
        quality: 1,
      });
      const asset = result.canceled ? undefined : result.assets[0];
      if (!asset) return;

      // Keep the largest centred square so more of the fish reaches the model.
      const size = Math.min(asset.width ?? 0, asset.height ?? 0);
      const crop: CropRect | undefined =
        size > 0
          ? {
              originX: Math.round(((asset.width ?? 0) - size) / 2),
              originY: Math.round(((asset.height ?? 0) - size) / 2),
              width: Math.round(size),
              height: Math.round(size),
            }
          : undefined;
      await classify(asset.uri, crop);
    } catch {
      setError('Could not open the gallery. Please try again.');
    } finally {
      scanning.current = false;
      setPhase('idle');
    }
  }

  const permissionGranted = permission?.granted ?? false;
  const busy = phase !== 'idle';
  const showCamera = focused && (phase === 'idle' || phase === 'capturing');

  return (
    <View style={styles.root}>
      {permissionGranted ? (
        showCamera && (
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing={facing}
            onCameraReady={() => setCameraReady(true)}
            onMountError={({ message }) => {
              setCameraReady(false);
              setError(message);
            }}
          />
        )
      ) : (
        <PermissionPanel
          permission={permission}
          onRequest={() => void requestPermission()}
          onBack={() => router.back()}
        />
      )}

      {permissionGranted && (
        <>
          <View style={[styles.topBar, { paddingTop: insets.top + spacing.sm }]}>
            <Pressable
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
              onPress={() => router.back()}
              disabled={busy}
              accessibilityLabel="Close scanner"
            >
              <Ionicons name="close" size={23} color="#FFFFFF" />
            </Pressable>
            <View style={styles.topTitleWrap}>
              <Text style={styles.topTitle}>Scan a fish</Text>
              <Text style={styles.topHint}>Center one whole fish — background is cropped</Text>
            </View>
            <View style={styles.topSpacer} />
          </View>

          {/* Dim everything outside the frame — that area is not analysed. */}
          <View style={[styles.mask, styles.maskTop, { height: frameTop }]} />
          <View style={[styles.mask, styles.maskBottom, { top: frameTop + frameHeight }]} />
          <View
            style={[styles.mask, { top: frameTop, height: frameHeight, left: 0, width: frameLeft }]}
          />
          <View
            style={[
              styles.mask,
              { top: frameTop, height: frameHeight, left: frameLeft + frameWidth, right: 0 },
            ]}
          />

          <View style={[styles.frameArea, { top: screenH * 0.22 }]}>
            <View style={styles.frameLabel}>
              <Text style={styles.frameLabelText}>FIT THE FISH INSIDE THE FRAME</Text>
            </View>
            <View style={[styles.frame, { width: frameWidth, height: frameHeight }]}>
              <View style={[styles.corner, styles.cornerTL]} />
              <View style={[styles.corner, styles.cornerTR]} />
              <View style={[styles.corner, styles.cornerBL]} />
              <View style={[styles.corner, styles.cornerBR]} />
            </View>
          </View>

          <View style={[styles.controls, { paddingBottom: insets.bottom + spacing.lg }]}>
            <Pressable
              style={({ pressed }) => [styles.sideButton, pressed && styles.pressed]}
              onPress={() => void pickFromGallery()}
              disabled={busy}
              accessibilityLabel="Choose a photo from the gallery"
            >
              <Ionicons name="images-outline" size={23} color="#FFFFFF" />
              <Text style={styles.sideLabel}>Gallery</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.shutter, pressed && styles.pressed]}
              onPress={() => void takePicture()}
              disabled={busy || !cameraReady}
              accessibilityLabel="Take a photo"
            >
              <View style={styles.shutterInner} />
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.sideButton, pressed && styles.pressed]}
              onPress={() => setFacing((current) => (current === 'back' ? 'front' : 'back'))}
              disabled={busy}
              accessibilityLabel="Flip the camera"
            >
              <Ionicons name="camera-reverse-outline" size={23} color="#FFFFFF" />
              <Text style={styles.sideLabel}>Flip</Text>
            </Pressable>
          </View>
        </>
      )}

      {error && (
        <View style={[styles.errorBox, { top: insets.top + 76 }]}>
          <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {phase === 'classifying' && (
        <View style={styles.busyOverlay}>
          <View style={styles.busyCard}>
            <View style={styles.busyLogoWrap}>
              <Image source={logoAsset} style={styles.busyLogo} resizeMode="contain" />
            </View>
            <ActivityIndicator size="large" color={colors.accentDeep} />
            <Text style={styles.busyTitle}>Identifying your fish…</Text>
            <Text style={styles.busySubtitle}>The model runs right here on your device</Text>
          </View>
        </View>
      )}
    </View>
  );
}

function PermissionPanel({
  permission,
  onRequest,
  onBack,
}: {
  permission: { granted: boolean; canAskAgain: boolean } | null;
  onRequest: () => void;
  onBack: () => void;
}) {
  return (
    <View style={styles.permissionPanel}>
      <View style={styles.permissionLogoWrap}>
        <Image source={logoAsset} style={styles.permissionLogo} resizeMode="contain" />
      </View>
      <Text style={styles.permissionOverline}>CAMERA ACCESS</Text>
      <Text style={styles.permissionTitle}>Let’s see the fish</Text>
      <Text style={styles.permissionBody}>
        FishScan uses the camera only to recognise fish from a photo. Your pictures stay on your
        phone — the model runs entirely offline.
      </Text>
      {permission && !permission.canAskAgain && (
        <Text style={styles.permissionNote}>
          Enable camera access in your phone’s Settings → Apps → FishScan.
        </Text>
      )}
      <Pressable
        style={({ pressed }) => [styles.permissionButton, pressed && styles.pressed]}
        onPress={onRequest}
      >
        <Ionicons name="camera-outline" size={19} color={colors.brandDeep} />
        <Text style={styles.permissionButtonText}>Allow camera</Text>
      </Pressable>
      <Pressable style={styles.permissionBack} onPress={onBack}>
        <Text style={styles.permissionBackText}>Not now</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0A1B24',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    backgroundColor: 'rgba(10, 27, 36, 0.62)',
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  topSpacer: {
    width: 44,
  },
  topTitleWrap: {
    flex: 1,
    alignItems: 'center',
  },
  topTitle: {
    ...typography.h3,
    color: '#FFFFFF',
  },
  topHint: {
    ...typography.caption,
    color: '#B9CCD7',
    marginTop: 1,
  },
  mask: {
    position: 'absolute',
    backgroundColor: 'rgba(6, 18, 25, 0.42)',
  },
  maskTop: {
    left: 0,
    right: 0,
  },
  maskBottom: {
    left: 0,
    right: 0,
    bottom: 0,
  },
  frameArea: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  frameLabel: {
    backgroundColor: 'rgba(10, 27, 36, 0.62)',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    marginBottom: spacing.md,
  },
  frameLabelText: {
    ...typography.overline,
    fontSize: 10,
    color: colors.accent,
  },
  frame: {
    width: '80%',
    height: 250,
  },
  corner: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderColor: colors.accent,
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 14 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 14 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 14 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 14 },
  controls: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: spacing.md,
    backgroundColor: 'rgba(10, 27, 36, 0.68)',
  },
  sideButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 78,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  sideLabel: {
    ...typography.caption,
    color: '#FFFFFF',
    marginTop: 4,
  },
  shutter: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 5,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  shutterInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
  },
  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.97 }],
  },
  errorBox: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    ...shadow.md,
  },
  errorText: {
    flex: 1,
    ...typography.small,
    color: colors.danger,
  },
  busyOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(10, 27, 36, 0.86)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  busyCard: {
    width: 282,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    ...shadow.lg,
  },
  busyLogoWrap: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  busyLogo: {
    width: 74,
    height: 74,
  },
  busyTitle: {
    ...typography.h3,
    color: colors.ink,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  busySubtitle: {
    ...typography.caption,
    color: colors.muted,
    marginTop: 4,
    textAlign: 'center',
  },
  permissionPanel: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.canvas,
  },
  permissionLogoWrap: {
    width: 118,
    height: 118,
    borderRadius: 59,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.md,
  },
  permissionLogo: {
    width: 92,
    height: 92,
  },
  permissionOverline: {
    ...typography.overline,
    color: colors.accentDeep,
    marginTop: spacing.lg,
  },
  permissionTitle: {
    ...typography.h1,
    color: colors.ink,
    marginTop: 6,
    textAlign: 'center',
  },
  permissionBody: {
    ...typography.body,
    lineHeight: 22,
    color: colors.muted,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  permissionNote: {
    ...typography.caption,
    color: colors.warning,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  permissionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
    backgroundColor: colors.accent,
    paddingVertical: 15,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.md,
    minWidth: 230,
    ...shadow.md,
  },
  permissionButtonText: {
    ...typography.h3,
    color: colors.brandDeep,
  },
  permissionBack: {
    marginTop: spacing.md,
    padding: spacing.sm,
  },
  permissionBackText: {
    ...typography.body,
    color: colors.muted,
  },
});
