import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useContact, useContactActions } from '@/db/provider';
import { colors, radius, spacing } from '@/theme';

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export default function ScheduleScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const contact = useContact(id);
  const { schedule } = useContactActions();

  const [date, setDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(Platform.OS === 'ios');
  const [title, setTitle] = useState('Follow up');
  const [saving, setSaving] = useState(false);

  function onChange(_event: DateTimePickerEvent, selected?: Date) {
    if (Platform.OS === 'android') setShowPicker(false);
    if (selected) setDate(selected);
  }

  async function handleSave() {
    if (!contact) return;
    setSaving(true);
    try {
      await schedule.mutateAsync({
        contactId: contact.id,
        contactName: contact.name,
        dueDate: toISODate(date),
        title: title.trim() || 'Follow up',
      });
      router.back();
    } catch (e) {
      Alert.alert('Could not schedule', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8} accessibilityLabel="Cancel">
          <Text style={styles.cancel}>Cancel</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Schedule Follow-up</Text>
        <Pressable onPress={handleSave} disabled={saving} hitSlop={8} accessibilityLabel="Save">
          <Text style={[styles.save, saving && { opacity: 0.5 }]}>Save</Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        {contact ? <Text style={styles.contactName}>With {contact.name}</Text> : null}

        <View style={styles.field}>
          <Text style={styles.label}>Title</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Quarterly check-in"
            placeholderTextColor={colors.textTertiary}
            style={styles.input}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Date</Text>
          {Platform.OS === 'android' ? (
            <Pressable onPress={() => setShowPicker(true)} style={styles.input}>
              <Text style={styles.dateText}>{toISODate(date)}</Text>
            </Pressable>
          ) : null}
          {showPicker ? (
            <DateTimePicker
              value={date}
              mode="date"
              display={Platform.OS === 'ios' ? 'inline' : 'default'}
              onChange={onChange}
              themeVariant="dark"
              minimumDate={new Date()}
            />
          ) : null}
        </View>

        <Text style={styles.hint}>
          This creates an all-day event on your Google Calendar (if connected).
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: colors.text,
  },
  cancel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 15,
    color: colors.textSecondary,
  },
  save: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: colors.accent,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  contactName: {
    fontFamily: 'Inter_500Medium',
    fontSize: 15,
    color: colors.textSecondary,
  },
  field: {
    gap: spacing.xs,
  },
  label: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: colors.textSecondary,
  },
  input: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    color: colors.text,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
  },
  dateText: {
    color: colors.text,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
  },
  hint: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: colors.textTertiary,
    lineHeight: 18,
  },
});
