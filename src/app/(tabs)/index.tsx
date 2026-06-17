import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/AuthProvider';
import { ContactCard } from '@/components/ContactCard';
import { SearchBar } from '@/components/SearchBar';
import { SegmentedControl } from '@/components/SegmentedControl';
import { StatCard } from '@/components/StatCard';
import { TagChip } from '@/components/TagChip';
import { useContactActions, useContacts, useFollowUps, useTags } from '@/db/provider';
import { colors, spacing } from '@/theme';
import type { ContactCategory } from '@/types';

type CategoryFilter = 'all' | ContactCategory;

export default function NetworkScreen() {
  const router = useRouter();
  const { signOut } = useAuth();
  const { contacts, isLoading } = useContacts();
  const tags = useTags();
  const followUps = useFollowUps();
  const { sync } = useContactActions();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const stats = useMemo(() => {
    const now = new Date();
    const month = now.getUTCMonth();
    const year = now.getUTCFullYear();
    const addedThisMonth = contacts.filter((c) => {
      const d = new Date(c.createdAt);
      return d.getUTCMonth() === month && d.getUTCFullYear() === year;
    }).length;
    const dueFollowUps = followUps.filter((f) => f.status === 'pending').length;
    return { total: contacts.length, addedThisMonth, dueFollowUps };
  }, [contacts, followUps]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return contacts.filter((c) => {
      if (category !== 'all' && c.category !== category) return false;
      if (activeTag && !c.tags.includes(activeTag)) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.company ?? '').toLowerCase().includes(q) ||
        (c.role ?? '').toLowerCase().includes(q)
      );
    });
  }, [contacts, query, category, activeTag]);

  const header = (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <View>
          <Text style={styles.title}>My Network</Text>
          <Text style={styles.subtitle}>{stats.total} contacts</Text>
        </View>
        <View style={styles.titleActions}>
          <Pressable
            onPress={() => sync.mutate()}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Sync Google contacts"
            style={styles.iconButton}
          >
            {sync.isPending ? (
              <ActivityIndicator size="small" color={colors.text} />
            ) : (
              <Ionicons name="sync" size={20} color={colors.text} />
            )}
          </Pressable>
          <Pressable
            onPress={signOut}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Sign out"
            style={styles.iconButton}
          >
            <Ionicons name="log-out-outline" size={20} color={colors.text} />
          </Pressable>
        </View>
      </View>

      <View style={styles.stats}>
        <StatCard label="Contacts" value={stats.total} />
        <StatCard label="Follow-ups" value={stats.dueFollowUps} accent={colors.warning} />
        <StatCard label="New this month" value={stats.addedThisMonth} accent={colors.success} />
      </View>

      <SearchBar value={query} onChangeText={setQuery} placeholder="Search contacts" />

      <SegmentedControl
        segments={[
          { value: 'all', label: 'All' },
          { value: 'personal', label: 'Personal' },
          { value: 'business', label: 'Business' },
        ]}
        value={category}
        onChange={setCategory}
      />

      {tags.length > 0 ? (
        <FlatList
          horizontal
          data={tags}
          keyExtractor={(t) => t.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tagRow}
          renderItem={({ item }) => (
            <TagChip
              label={item.name}
              onPress={() => setActiveTag(activeTag === item.name ? null : item.name)}
              selected={activeTag === item.name}
            />
          )}
        />
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <FlatList
        data={filtered}
        keyExtractor={(c) => c.id}
        ListHeaderComponent={header}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <ContactCard contact={item} onPress={() => router.push(`/contact/${item.id}`)} />
        )}
        ListEmptyComponent={
          isLoading ? (
            <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.xxl }} />
          ) : (
            <Text style={styles.empty}>No contacts yet. Tap + to add one.</Text>
          )
        }
      />

      <Pressable
        onPress={() => router.push('/contact/new')}
        accessibilityRole="button"
        accessibilityLabel="Add contact"
        style={({ pressed }) => [styles.fab, pressed && { opacity: 0.85 }]}
      >
        <Ionicons name="add" size={28} color={colors.onAccent} />
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 120,
    gap: spacing.sm,
  },
  header: {
    gap: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    color: colors.text,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: colors.textSecondary,
  },
  titleActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tagRow: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  empty: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: colors.textTertiary,
    textAlign: 'center',
    marginTop: spacing.xxl,
  },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.xl,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
});
