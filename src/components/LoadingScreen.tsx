import { useEffect, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';

import { LinearGradient } from 'expo-linear-gradient';

import logoAsset from '../../assets/brand/logo.png';
import { brandGradient, colors, radius, spacing, typography } from '../theme';

/**
 * Branded startup experience shown while TensorFlow.js loads the model.
 * Native splash screens cannot be previewed in Expo Go, so this JS screen is
 * the one users actually see during development — and it uses the real logo.
 */
export default function LoadingScreen({
  fade,
  status,
}: {
  /** 1 → 0 when the model is ready; the parent swaps screens after the fade. */
  fade: Animated.Value;
  status: 'loading' | 'error';
}) {
  const [pulse] = useState(() => new Animated.Value(1));
  const [slide] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const breathe = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.045,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    const sweep = Animated.loop(
      Animated.sequence([
        Animated.timing(slide, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(slide, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );

    breathe.start();
    sweep.start();
    return () => {
      breathe.stop();
      sweep.stop();
    };
  }, [pulse, slide]);

  const translateX = slide.interpolate({ inputRange: [0, 1], outputRange: [-90, 90] });

  return (
    <Animated.View style={[styles.root, { opacity: fade }]}>
      <LinearGradient colors={[...brandGradient]} style={StyleSheet.absoluteFill} />

      {/* Quiet brand geometries — no images, no extra libraries. */}
      <View style={[styles.glow, styles.glowTop]} />
      <View style={[styles.glow, styles.glowBottom]} />

      <View style={styles.center}>
        <Animated.View style={{ transform: [{ scale: pulse }] }}>
          <View style={styles.logoHalo}>
            <Image source={logoAsset} style={styles.logo} resizeMode="contain" />
          </View>
        </Animated.View>

        <Text style={styles.brand}>FishScan</Text>
        <Text style={styles.tagline}>Know the fish on your plate</Text>

        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressBar, { transform: [{ translateX }] }]} />
        </View>
        <Text style={styles.status}>
          {status === 'error'
            ? 'Model unavailable — opening the species guide'
            : 'Preparing on-device fish model…'}
        </Text>
      </View>

      <View style={styles.footer}>
        <View style={styles.footerPill}>
          <Text style={styles.footerText}>10 LOCAL SPECIES  ·  ON-DEVICE AI</Text>
        </View>
      </View>
    </Animated.View>
  );
}

const shadowHalo = {
  shadowColor: '#000000',
  shadowOffset: { width: 0, height: 18 },
  shadowOpacity: 0.28,
  shadowRadius: 32,
  elevation: 12,
} as const;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(248,160,72,0.14)',
  },
  glowTop: {
    width: 420,
    height: 420,
    top: -180,
    right: -150,
    backgroundColor: 'rgba(248,160,72,0.05)',
  },
  glowBottom: {
    width: 320,
    height: 320,
    bottom: -150,
    left: -120,
    backgroundColor: 'rgba(255,255,255,0.035)',
  },
  center: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    width: '100%',
  },
  logoHalo: {
    width: 188,
    height: 188,
    borderRadius: 94,
    backgroundColor: 'rgba(255,255,255,0.97)',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadowHalo,
  },
  logo: {
    width: 152,
    height: 152,
  },
  brand: {
    ...typography.hero,
    color: colors.onBrand,
    marginTop: spacing.lg,
  },
  tagline: {
    ...typography.body,
    color: colors.onBrandMuted,
    marginTop: 6,
    textAlign: 'center',
  },
  progressTrack: {
    width: 208,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.16)',
    marginTop: spacing.xl,
    overflow: 'hidden',
  },
  progressBar: {
    width: 92,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.accent,
  },
  status: {
    ...typography.caption,
    color: colors.onBrandMuted,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: spacing.xl + spacing.sm,
    alignItems: 'center',
  },
  footerPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  footerText: {
    ...typography.overline,
    fontSize: 10,
    color: colors.onBrandMuted,
  },
});
