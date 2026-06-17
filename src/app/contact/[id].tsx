import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { TagChip } from '@/components/TagChip';
import {
  useActivitiesFor,
  useContact,
  useContactActions,
} from '@/db/provider';
import { colors, radius, spacing } from '@/theme';

export default function ContactProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const contact = useContact(id);
  const activities = useActivitiesFor(id);
  const { logActivity, remove } = useContactActions();

  const [activityText, setActivityText] = useState('');

  if (!contact) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.missing}>Contact not found.</Text>
      </SafeAreaView>
    );
  }

  const subtitle = [contact.role, contact.company].filter(Boolean).join(' · ');

  function handleLogActivity() {
    const title = activityText.trim();
    if (!title || !contact) return;
    logActivity.mutate({ contactId: contact.id, title });
    setActivityText('');
  }

  function handleDelete() {
    if (!contact) return;
    Alert.alert('Delete contact', `Remove ${contact.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          remove.mutate(contact.id);
          router.back();
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={8} accessibilityLabel="Back">
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>
        <View style={styles.topActions}>
          <Pressable
            onPress={() => router.push({ pathname: '/contact/new', params: { id: contact.id } })}
            hitSlop={8}
            accessibilityLabel="Edit contact"
          >
            <Ionicons name="create-outline" size={22} color={colors.text} />
          </Pressable>
          <Pressable onPress={handleDelete} hitSlop={8} accessibilityLabel="Delete contact">
            <Ionicons name="trash-outline" size={22} color={colors.danger} />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heroSection}>
          <Avatar name={contact.name} size={72} />
          <Text style={styles.name}>{contact.name}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          {contact.tags.length > 0 ? (
            <View style={styles.tags}>
              {contact.tags.map((tag) => (
                <TagChip key={tag} label={tag} />
              ))}
            </View>
          ) : null}
        </View>

        <View style={styles.actionsRow}>
          <Pressable
            style={styles.action}
            onPress={() =>
              router.push({ pathname: '/contact/schedule', params: { id: contact.id } })
            }
            accessibilityLabel="Schedule follow-up"
          >
            <Ionicons name="calendar-outline" size={20} color={colors.accent} />
            <Text style={styles.actionText}>Schedule</Text>
          </Pressable>
        </View>

        {(contact.email || contact.linkedin || contact.howWeMet) && (
          <View style={styles.card}>
            {contact.email ? <InfoRow icon="mail-outline" value={contact.email} /> : null}
            {contact.linkedin ? <InfoRow icon="logo-linkedin" value={contact.linkedin} /> : null}
            {contact.howWeMet ? (
              <InfoRow icon="people-outline" value={`Met: ${contact.howWeMet}`} />
            ) : null}
          </View>
        )}

        {contact.notes ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <Text style={styles.notes}>{contact.notes}</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Log activity</Text>
          <View style={styles.activityInputRow}>
            <TextInput
              value={activityText}
              onChangeText={setActivityText}
              placeholder="e.g. Coffee chat"
              placeholderTextColor={colors.textTertiary}
              style={styles.activityInput}
            />
            <Pressable
              onPress={handleLogActivity}
              style={styles.addActivity}
              accessibilityLabel="Add activity"
            >
              <Ionicons name="add" size={22} color={colors.onAccent} />
            </Pressable>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Timeline</Text>
          {activities.length > 0 ? (
            activities.map((a) => (
              <View key={a.id} style={styles.timelineRow}>
                <View style={styles.dot} />
                <View style={styles.timelineBody}>
                  <Text style={styles.timelineTitle}>{a.title}</Text>
                  <Text style={styles.timelineDate}>{a.occurredOn}</Text>
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.empty}>No activity logged yet.</Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({ icon, value }: { icon: keyof typeof Ionicons.glyphMap; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={18} color={colors.textSecondary} />
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  topActions: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  heroSection: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  name: {
    fontFamily: 'Inter_700Bold',
    fontSize: 24,
    color: colors.text,
    marginTop: spacing.sm,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    color: colors.textSecondary,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  action: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  actionText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: colors.text,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  sectionTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  notes: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    color: colors.text,
    lineHeight: 22,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  infoValue: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    color: colors.text,
  },
  activityInputRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  activityInput: {
    flex: 1,
    height: 44,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.md,
    color: colors.text,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
  },
  addActivity: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineRow: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.accent,
    marginTop: 5,
  },
  timelineBody: {
    flex: 1,
  },
  timelineTitle: {
    fontFamily: 'Inter_500Medium',
    fontSize: 15,
    color: colors.text,
  },
  timelineDate: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: colors.textTertiary,
  },
  empty: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: colors.textTertiary,
  },
  missing: {
    fontFamily: 'Inter_400Regular',
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xxl,
  },
});
