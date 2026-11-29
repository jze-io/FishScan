import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, Stack, useLocalSearchParams } from 'expo-router';

import { FISH } from '../../data/fish';
import { colors, radius, shadow, spacing, typography } from '../../theme';

export default function FishDetailScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === 'string' ? params.id : '';
  const fish = FISH.find((entry) => entry.id === id);

  if (!fish) {
    return <Redirect href="/" />;
  }

  return (
    <>
      <Stack.Screen options={{ title: fish.name }} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <LinearGradient colors={[colors.brand, colors.brandDeep]} style={styles.header}>
          <View style={styles.headerRing} />
          <View style={styles.headerTop}>
            <View style={[styles.headerAccent, { backgroundColor: fish.color }]} />
            <View style={styles.headerBadge}>
              <Text style={styles.headerBadgeText}>
                SPECIES {fish.index + 1} / {FISH.length}
              </Text>
            </View>
          </View>
          <Text style={styles.headerName}>{fish.name}</Text>
          <Text style={styles.headerEnglish}>{fish.englishName}</Text>
          <Text style={styles.headerScientific}>{fish.scientificName}</Text>
        </LinearGradient>

        <Section title="About this fish" icon="information-circle-outline">
          <Text style={styles.paragraph}>{fish.description}</Text>
        </Section>

        <Section title="Nutrients per 100 g" icon="flask-outline" hint="raw, edible portion">
          <View style={styles.nutrientGrid}>
            {fish.nutrients.map((nutrient) => (
              <View key={nutrient.label} style={styles.nutrientCard}>
                <View style={styles.nutrientDot} />
                <Text style={styles.nutrientValue} numberOfLines={2}>
                  {nutrient.value}
                </Text>
                <Text style={styles.nutrientLabel} numberOfLines={2}>
                  {nutrient.label}
                </Text>
              </View>
            ))}
          </View>
        </Section>

        <Section title="Health benefits" icon="heart-outline">
          {fish.benefits.map((benefit) => (
            <View key={benefit} style={styles.listRow}>
              <View style={styles.checkCircle}>
                <Ionicons name="checkmark" size={12} color={colors.success} />
              </View>
              <Text style={styles.listText}>{benefit}</Text>
            </View>
          ))}
        </Section>

        <Section title="Who should avoid it" icon="alert-circle-outline" danger>
          <View style={styles.dangerCard}>
            {fish.avoid.map((rule) => (
              <View key={rule} style={styles.listRow}>
                <View style={styles.warnCircle}>
                  <Ionicons name="warning-outline" size={13} color={colors.danger} />
                </View>
                <Text style={styles.listText}>{rule}</Text>
              </View>
            ))}
          </View>
        </Section>

        {fish.note && (
          <View style={styles.noteCard}>
            <View style={styles.noteIcon}>
              <Ionicons name="pricetag-outline" size={17} color={colors.accentDeep} />
            </View>
            <Text style={styles.noteText}>
              <Text style={styles.noteTitle}>About the name: </Text>
              {fish.note}
            </Text>
          </View>
        )}

        <Text style={styles.disclaimer}>
          Nutrient values are literature means per 100 g raw, edible portion (FishBase, FAO, USDA);
          cooking method changes fat and sodium substantially. Guidance follows FDA/EPA fish
          advice and the Mayo Clinic gout diet. Educational information only — not medical advice.
        </Text>
      </ScrollView>
    </>
  );
}

function Section({
  title,
  icon,
  hint,
  danger = false,
  children,
}: {
  title: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  hint?: string;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={[styles.sectionIcon, danger && styles.sectionIconDanger]}>
          <Ionicons name={icon} size={17} color={danger ? colors.danger : colors.brand} />
        </View>
        <View style={styles.sectionHeaderText}>
          <Text style={[styles.sectionTitle, danger && styles.sectionTitleDanger]}>{title}</Text>
          {hint && <Text style={styles.sectionHint}>{hint}</Text>}
        </View>
      </View>
      {children}
    </View>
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
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl + spacing.sm,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    overflow: 'hidden',
  },
  headerRing: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    borderWidth: 1,
    borderColor: 'rgba(248,160,72,0.22)',
    right: -110,
    top: -120,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerAccent: {
    width: 38,
    height: 5,
    borderRadius: 3,
  },
  headerBadge: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  headerBadgeText: {
    ...typography.overline,
    fontSize: 10,
    color: colors.accent,
  },
  headerName: {
    ...typography.h1,
    color: colors.onBrand,
    marginTop: spacing.lg,
  },
  headerEnglish: {
    ...typography.body,
    color: colors.onBrandMuted,
    marginTop: 3,
  },
  headerScientific: {
    ...typography.small,
    fontStyle: 'italic',
    color: colors.onBrandMuted,
    marginTop: 6,
  },
  section: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    padding: spacing.md,
    ...shadow.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  sectionIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionIconDanger: {
    backgroundColor: colors.dangerSoft,
  },
  sectionHeaderText: {
    flex: 1,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.ink,
  },
  sectionTitleDanger: {
    color: colors.danger,
  },
  sectionHint: {
    ...typography.caption,
    color: colors.muted,
  },
  paragraph: {
    ...typography.body,
    lineHeight: 23,
    color: colors.text,
  },
  nutrientGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  nutrientCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    padding: spacing.sm,
  },
  nutrientDot: {
    width: 14,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.accent,
    marginBottom: 6,
  },
  nutrientValue: {
    ...typography.h3,
    color: colors.brand,
  },
  nutrientLabel: {
    ...typography.caption,
    color: colors.muted,
    marginTop: 2,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  warnCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  listText: {
    flex: 1,
    ...typography.small,
    lineHeight: 20,
    color: colors.text,
  },
  dangerCard: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.sm,
    padding: spacing.sm,
  },
  noteCard: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    padding: spacing.md,
  },
  noteIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteText: {
    flex: 1,
    ...typography.small,
    lineHeight: 20,
    color: colors.text,
  },
  noteTitle: {
    fontWeight: '800',
  },
  disclaimer: {
    ...typography.caption,
    lineHeight: 18,
    color: colors.muted,
    marginHorizontal: spacing.md,
    marginTop: spacing.lg,
  },
});
