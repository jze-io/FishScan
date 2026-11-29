import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';

import { FISH_BY_INDEX, getFishByIndex } from '../data/fish';
import { messageOf, saveScanToHistory } from '../lib/api';
import { getPendingThumbnail, takePendingThumbnail } from '../lib/pendingThumbnail';
import { colors, radius, shadow, spacing, typography } from '../theme';

type Ranked = { index: number; probability: number };
type SaveState = 'saving' | 'saved' | 'savedNoPhoto' | 'failed';

function parseProbabilities(raw: unknown): number[] | null {
  if (typeof raw !== 'string') return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.some((v) => typeof v !== 'number')) return null;
    return parsed as number[];
  } catch {
    return null;
  }
}

export default function ResultScreen() {
  const params = useLocalSearchParams<{ uri?: string; probs?: string }>();

  const uri = typeof params.uri === 'string' ? params.uri : '';
  const probabilities = parseProbabilities(params.probs);

  const ranked = useMemo<Ranked[]>(() => {
    if (!probabilities) return [];
    return probabilities
      .map((probability, index) => ({ index, probability }))
      .sort((a, b) => b.probability - a.probability);
  }, [probabilities]);

  const top = ranked[0];
  const fish = top ? getFishByIndex(top.index) : undefined;

  // Store this scan in the MySQL history table (once per result screen).
  const savedRef = useRef(false);
  const [saveState, setSaveState] = useState<SaveState>('saving');
  const [saveError, setSaveError] = useState('');

  // The camera cache file may already be gone by the time this screen renders.
  // Keep the JPEG produced during classification as a stable data URI preview.
  const [previewUri] = useState(() => {
    const base64 = getPendingThumbnail();
    return base64 ? `data:image/jpeg;base64,${base64}` : '';
  });

  useEffect(() => {
    if (savedRef.current || !uri || !fish || !top) return;
    savedRef.current = true;

    saveScanToHistory({
      imageUri: uri,
      // Produced while the camera photo was being classified — no file re-open.
      thumbnailBase64: takePendingThumbnail(),
      classIndex: fish.index,
      probability: top.probability,
      ranked,
    })
      .then((record) => setSaveState(record.image_url ? 'saved' : 'savedNoPhoto'))
      .catch((error: unknown) => {
        setSaveState('failed');
        setSaveError(messageOf(error));
      });
  }, [uri, fish, top, ranked]);

  if (!uri || !fish || !top) {
    return (
      <View style={styles.empty}>
        <Ionicons name="help-circle-outline" size={48} color={colors.muted} />
        <Text style={styles.emptyTitle}>No scan result</Text>
        <Text style={styles.emptyBody}>Go back and scan a fish to see its profile here.</Text>
        <Pressable style={styles.primaryButton} onPress={() => router.replace('/scan')}>
          <Text style={styles.primaryButtonText}>Scan a fish</Text>
        </Pressable>
      </View>
    );
  }

  const confidence = Math.round(top.probability * 100);
  const lowConfidence = top.probability < 0.5;
  const others = ranked.slice(1, 5).filter((entry) => entry.probability > 0.001);
  const filledSegments = Math.max(1, Math.round(top.probability * 10));

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.imageCard}>
        <Image source={{ uri: previewUri || uri }} style={styles.image} resizeMode="cover" />
        <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(8,20,28,0.72)']} style={styles.imageShade} />
        <View style={styles.imageCaption}>
          <Text style={styles.imageCaptionText}>YOUR SCAN</Text>
          <View
            style={[
              styles.confidenceBadge,
              { backgroundColor: lowConfidence ? colors.warning : colors.accent },
            ]}
          >
            <Ionicons name="sparkles" size={14} color={colors.brandDeep} />
            <Text style={styles.confidenceBadgeText}>{confidence}% match</Text>
          </View>
        </View>
      </View>

      <View style={styles.identityCard}>
        <Text style={styles.overline}>IDENTIFIED AS</Text>
        <Text style={styles.name}>{fish.name}</Text>
        <Text style={styles.englishName}>{fish.englishName}</Text>
        <Text style={styles.scientific}>{fish.scientificName}</Text>
        <Text style={styles.tagline}>{fish.tagline}</Text>

        {lowConfidence && (
          <View style={styles.lowConfidence}>
            <Ionicons name="warning-outline" size={17} color={colors.warning} />
            <Text style={styles.lowConfidenceText}>
              Confidence is low — try a clearer photo with the whole fish visible and good lighting.
            </Text>
          </View>
        )}
      </View>

      <View style={styles.card}>
        <View style={styles.cardHead}>
          <Text style={styles.cardTitle}>Model confidence</Text>
          <Text style={[styles.confidenceValue, lowConfidence && styles.confidenceValueLow]}>
            {confidence}%
          </Text>
        </View>

        <View style={styles.segments}>
          {Array.from({ length: 10 }, (_, index) => (
            <View
              key={index}
              style={[
                styles.segment,
                index < filledSegments && {
                  backgroundColor: lowConfidence ? colors.warning : colors.accent,
                },
              ]}
            />
          ))}
        </View>
        <Text style={styles.confidenceHint}>
          {confidence >= 80
            ? 'Strong match'
            : confidence >= 50
              ? 'Possible match — compare with the profile'
              : 'Weak match — retake the photo'}
        </Text>

        {others.length > 0 && (
          <>
            <View style={styles.divider} />
            <Text style={styles.subTitle}>Other possibilities</Text>
            {others.map((entry) => {
              const candidate = getFishByIndex(entry.index);
              return (
                <ProbabilityBar
                  key={entry.index}
                  label={candidate?.name ?? FISH_BY_INDEX[entry.index]?.name ?? ''}
                  value={entry.probability}
                />
              );
            })}
          </>
        )}
      </View>

      <Pressable
        style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
        onPress={() => router.push({ pathname: '/fish/[id]', params: { id: fish.id } })}
      >
        <Ionicons name="book-outline" size={18} color={colors.brandDeep} />
        <Text style={styles.primaryButtonText}>See full profile</Text>
        <Ionicons name="arrow-forward" size={18} color={colors.brandDeep} />
      </Pressable>

      <Pressable
        style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
        onPress={() => router.replace('/scan')}
      >
        <Ionicons name="camera-outline" size={18} color={colors.brand} />
        <Text style={styles.secondaryButtonText}>Scan another fish</Text>
      </Pressable>

      <View style={styles.saveRow}>
        {saveState === 'saving' && (
          <>
            <Ionicons name="cloud-upload-outline" size={15} color={colors.muted} />
            <Text style={styles.saveText}>Saving to scan history…</Text>
          </>
        )}
        {saveState === 'saved' && (
          <>
            <Ionicons name="checkmark-circle" size={16} color={colors.success} />
            <Text style={styles.saveText}>Saved to scan history</Text>
            <Pressable onPress={() => router.push('/history')} hitSlop={8}>
              <Text style={styles.saveLink}>View</Text>
            </Pressable>
          </>
        )}
        {saveState === 'savedNoPhoto' && (
          <>
            <Ionicons name="checkmark-circle-outline" size={16} color={colors.success} />
            <Text style={styles.saveText}>Saved — photo could not be attached</Text>
            <Pressable onPress={() => router.push('/history')} hitSlop={8}>
              <Text style={styles.saveLink}>View</Text>
            </Pressable>
          </>
        )}
        {saveState === 'failed' && (
          <>
            <Ionicons name="cloud-offline-outline" size={16} color={colors.muted} />
            <Text style={styles.saveText}>Not saved — {saveError}</Text>
          </>
        )}
      </View>

      <Text style={styles.disclaimer}>
        Identified on your device by an AI model trained on 10 Philippine market fish. Species can
        look alike — when in doubt, ask the vendor or a fisheries expert.
      </Text>
    </ScrollView>
  );
}

function ProbabilityBar({ label, value }: { label: string; value: number }) {
  const percent = Math.round(value * 100);
  const width = Math.max(2, percent);
  // A small but non-zero probability must not read as an outright 0%.
  const display = percent === 0 && value > 0 ? '<1%' : `${percent}%`;
  return (
    <View style={styles.barRow}>
      <View style={styles.barLabelRow}>
        <Text style={styles.barLabel} numberOfLines={1}>
          {label}
        </Text>
        <Text style={styles.barValue}>{display}</Text>
      </View>
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${width}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  imageCard: {
    height: 250,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.brandDeep,
    ...shadow.md,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageShade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 110,
  },
  imageCaption: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  imageCaptionText: {
    ...typography.overline,
    color: 'rgba(255,255,255,0.8)',
  },
  confidenceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  confidenceBadgeText: {
    ...typography.small,
    fontWeight: '800',
    color: colors.brandDeep,
  },
  identityCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginTop: spacing.md,
    ...shadow.sm,
  },
  overline: {
    ...typography.overline,
    color: colors.accentDeep,
  },
  name: {
    ...typography.h1,
    color: colors.ink,
    marginTop: 6,
  },
  englishName: {
    ...typography.body,
    color: colors.muted,
    marginTop: 2,
  },
  scientific: {
    ...typography.small,
    fontStyle: 'italic',
    color: colors.brandSoft,
    marginTop: 6,
  },
  tagline: {
    ...typography.small,
    lineHeight: 20,
    color: colors.text,
    marginTop: spacing.md,
  },
  lowConfidence: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    backgroundColor: colors.warningSoft,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginTop: spacing.md,
  },
  lowConfidenceText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: '#8A5A17',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginTop: spacing.md,
    ...shadow.sm,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    ...typography.h3,
    color: colors.ink,
  },
  confidenceValue: {
    ...typography.h2,
    color: colors.accentDeep,
  },
  confidenceValueLow: {
    color: colors.warning,
  },
  segments: {
    flexDirection: 'row',
    gap: 5,
    marginTop: spacing.md,
  },
  segment: {
    flex: 1,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.surfaceAlt,
  },
  confidenceHint: {
    ...typography.caption,
    color: colors.muted,
    marginTop: spacing.sm,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  subTitle: {
    ...typography.overline,
    color: colors.muted,
    marginBottom: spacing.sm,
  },
  barRow: {
    marginBottom: spacing.sm,
  },
  barLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  barLabel: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    marginRight: spacing.sm,
  },
  barValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.brandSoft,
  },
  barTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: colors.brandSoft,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: 16,
    marginTop: spacing.lg,
    ...shadow.md,
  },
  primaryButtonText: {
    ...typography.h3,
    color: colors.brandDeep,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 14,
    marginTop: spacing.sm,
    ...shadow.sm,
  },
  secondaryButtonText: {
    ...typography.body,
    color: colors.brand,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  saveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.md,
    minHeight: 20,
    flexWrap: 'wrap',
  },
  saveText: {
    ...typography.caption,
    color: colors.muted,
  },
  saveLink: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.accentDeep,
    textDecorationLine: 'underline',
  },
  disclaimer: {
    ...typography.caption,
    lineHeight: 18,
    color: colors.muted,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.canvas,
  },
  emptyTitle: {
    ...typography.h2,
    color: colors.ink,
    marginTop: spacing.sm,
  },
  emptyBody: {
    ...typography.body,
    color: colors.muted,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
});
