import { useEffect, useState } from 'react';
import { Animated, Easing, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';

import { FISH, type Fish } from '../data/fish';
import { getModel } from '../lib/model';
import { colors, radius, shadow, spacing, typography } from '../theme';
import LoadingScreen from '../components/LoadingScreen';

type ModelState = 'loading' | 'ready' | 'error';

export default function HomeScreen() {
  const [modelState, setModelState] = useState<ModelState>('loading');
  const [loaderVisible, setLoaderVisible] = useState(true);
  const [fade] = useState(() => new Animated.Value(1));

  useEffect(() => {
    let mounted = true;
    getModel()
      .then(() => {
        if (mounted) setModelState('ready');
      })
      .catch(() => {
        if (mounted) setModelState('error');
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Fade the branded loader out once the model has settled (ready *or* error).
  useEffect(() => {
    if (modelState === 'loading') return;
    const animation = Animated.timing(fade, {
      toValue: 0,
      duration: 420,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished) setLoaderVisible(false);
    });
    return () => animation.stop();
  }, [modelState, fade]);

  if (loaderVisible) {
    return <LoadingScreen fade={fade} status={modelState === 'error' ? 'error' : 'loading'} />;
  }

  const statusLabel =
    modelState === 'ready'
      ? 'AI model ready'
      : modelState === 'error'
        ? 'Model unavailable — species guide still works'
        : 'Loading model…';

  const statusColor =
    modelState === 'ready'
      ? colors.success
      : modelState === 'error'
        ? colors.accent
        : colors.onBrandMuted;

  return (
    <FlatList
      style={styles.container}
      data={FISH}
      keyExtractor={(fish) => fish.id}
      numColumns={2}
      contentContainerStyle={styles.content}
      columnWrapperStyle={styles.column}
      ListHeaderComponent={
        <View>
          <LinearGradient colors={[colors.brand, colors.brandDeep]} style={styles.hero}>
            <View style={styles.heroOrbit} />
            <View style={styles.heroOrbitSmall} />

            <View style={styles.eyebrow}>
              <View style={styles.eyebrowDot} />
              <Text style={styles.eyebrowText}>SMART FISH IDENTIFICATION</Text>
            </View>

            <Text style={styles.heroTitle}>
              Know the fish{'\n'}on your plate
            </Text>
            <Text style={styles.heroSubtitle}>
              Point your camera at a local fish and get its name, nutrients, health benefits — and
              who should avoid eating it.
            </Text>

            <View style={styles.statusPill}>
              <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
              <Text style={styles.statusText}>{statusLabel}</Text>
            </View>
          </LinearGradient>

          <View style={styles.actions}>
            <Pressable
              style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
              onPress={() => router.push('/scan')}
            >
              <Ionicons name="camera" size={21} color={colors.brandDeep} />
              <Text style={styles.primaryButtonText}>Scan a fish</Text>
              <Ionicons name="arrow-forward" size={20} color={colors.brandDeep} />
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
              onPress={() => router.push('/history')}
            >
              <Ionicons name="time-outline" size={19} color={colors.brand} />
              <Text style={styles.secondaryButtonText}>View scan history</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.brand} />
            </Pressable>
          </View>

          <View style={styles.stats}>
            <Stat icon="fish-outline" value="10" label="local species" />
            <Stat icon="phone-portrait-outline" value="On-device" label="AI model" />
            <Stat icon="shield-checkmark-outline" value="Private" label="by default" />
          </View>

          <View style={styles.sectionHead}>
            <View>
              <Text style={styles.sectionOverline}>THE SPECIES</Text>
              <Text style={styles.sectionTitle}>Explore the fish</Text>
            </View>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{FISH.length}</Text>
            </View>
          </View>
          <Text style={styles.sectionSubtitle}>
            Tap any fish to read the same profile shown after a scan.
          </Text>
        </View>
      }
      renderItem={({ item }) => <FishCard fish={item} />}
      ListFooterComponent={
        <View style={styles.footerNote}>
          <Ionicons name="information-circle-outline" size={15} color={colors.muted} />
          <Text style={styles.footer}>
            Nutrient values are per 100 g raw, edible portion (FishBase, FAO, USDA). Educational
            information only — not medical advice.
          </Text>
        </View>
      }
    />
  );
}

function Stat({
  icon,
  value,
  label,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  value: string;
  label: string;
}) {
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={18} color={colors.accentDeep} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function FishCard({ fish }: { fish: Fish }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      onPress={() => router.push({ pathname: '/fish/[id]', params: { id: fish.id } })}
    >
      <View style={styles.cardTop}>
        <View style={[styles.cardAccent, { backgroundColor: fish.color }]} />
        <View style={styles.indexBadge}>
          <Text style={styles.indexBadgeText}>{fish.index + 1}</Text>
        </View>
      </View>
      <Text style={styles.cardName} numberOfLines={1}>
        {fish.name}
      </Text>
      <Text style={styles.cardEnglish} numberOfLines={1}>
        {fish.englishName}
      </Text>
      <Text style={styles.cardScientific} numberOfLines={1}>
        {fish.scientificName}
      </Text>
      <View style={styles.cardFooter}>
        <Text style={styles.cardLink}>View profile</Text>
        <Ionicons name="arrow-forward" size={14} color={colors.accentDeep} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  content: {
    paddingBottom: spacing.xl,
  },
  hero: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl + spacing.sm,
    paddingBottom: spacing.xl + spacing.md,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    overflow: 'hidden',
  },
  heroOrbit: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    borderWidth: 1,
    borderColor: 'rgba(248,160,72,0.22)',
    top: -130,
    right: -80,
  },
  heroOrbitSmall: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(248,160,72,0.07)',
    bottom: -70,
    right: 20,
  },
  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  eyebrowText: {
    ...typography.overline,
    color: colors.accent,
  },
  heroTitle: {
    ...typography.hero,
    color: colors.onBrand,
    marginTop: spacing.md,
  },
  heroSubtitle: {
    ...typography.small,
    lineHeight: 20,
    color: colors.onBrandMuted,
    marginTop: spacing.sm,
    maxWidth: 340,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    marginTop: spacing.lg,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    ...typography.caption,
    color: colors.onBrand,
  },
  actions: {
    paddingHorizontal: spacing.lg,
    marginTop: -spacing.md,
    gap: spacing.sm,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.accent,
    paddingVertical: 17,
    borderRadius: radius.md,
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
    paddingVertical: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.sm,
  },
  secondaryButtonText: {
    ...typography.body,
    color: colors.brand,
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.99 }],
  },
  stats: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    ...shadow.sm,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    ...typography.small,
    fontWeight: '800',
    color: colors.ink,
    marginTop: 4,
  },
  statLabel: {
    ...typography.caption,
    color: colors.muted,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginHorizontal: spacing.lg,
    marginTop: spacing.xl,
  },
  sectionOverline: {
    ...typography.overline,
    color: colors.accentDeep,
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.ink,
    marginTop: 4,
  },
  countBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeText: {
    ...typography.small,
    fontWeight: '800',
    color: colors.accentDeep,
  },
  sectionSubtitle: {
    ...typography.small,
    color: colors.muted,
    marginHorizontal: spacing.lg,
    marginTop: 4,
    marginBottom: spacing.md,
  },
  column: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadow.sm,
  },
  cardPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  cardAccent: {
    width: 30,
    height: 5,
    borderRadius: 3,
  },
  indexBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indexBadgeText: {
    ...typography.caption,
    fontWeight: '800',
    color: colors.brandSoft,
  },
  cardName: {
    ...typography.h3,
    color: colors.ink,
  },
  cardEnglish: {
    ...typography.caption,
    color: colors.muted,
    marginTop: 2,
  },
  cardScientific: {
    ...typography.caption,
    fontStyle: 'italic',
    color: colors.brandSoft,
    marginTop: 6,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  cardLink: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.accentDeep,
  },
  footerNote: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
  },
  footer: {
    ...typography.caption,
    lineHeight: 18,
    color: colors.muted,
    flex: 1,
  },
});
