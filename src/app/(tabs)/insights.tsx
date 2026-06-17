import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StatCard } from '@/components/StatCard';
import { useContacts, useFollowUps } from '@/db/provider';
import { colors, radius, spacing, tagColor } from '@/theme';

interface BarDatum {
  label: string;
  count: number;
}

function aggregate(values: (string | null | undefined)[]): BarDatum[] {
  const counts = new Map<string, number>();
  for (const v of values) {
    const key = (v ?? '').trim();
    if (!key) continue;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}

function BarRow({ datum, max }: { datum: BarDatum; max: number }) {
  const palette = tagColor(datum.label);
  const widthPct = max > 0 ? Math.max(8, (datum.count / max) * 100) : 0;
  return (
    <View style={styles.barRow}>
      <Text style={styles.barLabel} numberOfLines={1}>
        {datum.label}
      </Text>
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${widthPct}%`, backgroundColor: palette.fg }]} />
      </View>
      <Text style={styles.barCount}>{datum.count}</Text>
    </View>
  );
}

export default function InsightsScreen() {
  const { contacts } = useContacts();
  const followUps = useFollowUps();

  const byTag = useMemo(
    () => aggregate(contacts.flatMap((c) => c.tags)),
    [contacts],
  );
  const byHowWeMet = useMemo(
    () => aggregate(contacts.map((c) => c.howWeMet)),
    [contacts],
  );

  const personal = contacts.filter((c) => c.category === 'personal').length;
  const business = contacts.filter((c) => c.category === 'business').length;
  const pending = followUps.filter((f) => f.status === 'pending').length;

  const tagMax = byTag[0]?.count ?? 0;
  const metMax = byHowWeMet[0]?.count ?? 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Insights</Text>

        <View style={styles.statsRow}>
          <StatCard label="Personal" value={personal} accent={colors.info} />
          <StatCard label="Business" value={business} accent={colors.accent} />
        </View>
        <View style={styles.statsRow}>
          <StatCard label="Total" value={contacts.length} accent={colors.success} />
          <StatCard label="Open follow-ups" value={pending} accent={colors.warning} />
        </View>

        <Section title="By tag">
          {byTag.length > 0 ? (
            byTag.map((d) => <BarRow key={d.label} datum={d} max={tagMax} />)
          ) : (
            <Text style={styles.empty}>No tags yet.</Text>
          )}
        </Section>

        <Section title="How we met">
          {byHowWeMet.length > 0 ? (
            byHowWeMet.map((d) => <BarRow key={d.label} datum={d} max={metMax} />)
          ) : (
            <Text style={styles.empty}>No data yet.</Text>
          )}
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    color: colors.text,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  section: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  sectionTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: colors.textSecondary,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  barLabel: {
    width: 90,
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: colors.text,
  },
  barTrack: {
    flex: 1,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceElevated,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  barCount: {
    width: 24,
    textAlign: 'right',
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: colors.textSecondary,
  },
  empty: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: colors.textTertiary,
  },
});
