import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SegmentedControl } from '@/components/SegmentedControl';
import { TagChip } from '@/components/TagChip';
import { useContact, useContactActions, useTags } from '@/db/provider';
import { colors, radius, spacing } from '@/theme';
import type { ContactCategory } from '@/types';

export default function ContactFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editing = useContact(id);
  const allTags = useTags();
  const { create, update } = useContactActions();

  const [name, setName] = useState(editing?.name ?? '');
  const [role, setRole] = useState(editing?.role ?? '');
  const [company, setCompany] = useState(editing?.company ?? '');
  const [howWeMet, setHowWeMet] = useState(editing?.howWeMet ?? '');
  const [email, setEmail] = useState(editing?.email ?? '');
  const [linkedin, setLinkedin] = useState(editing?.linkedin ?? '');
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [category, setCategory] = useState<ContactCategory>(editing?.category ?? 'business');
  const [selectedTags, setSelectedTags] = useState<string[]>(editing?.tags ?? []);
  const [newTag, setNewTag] = useState('');
  const [saving, setSaving] = useState(false);

  const tagOptions = useMemo(() => {
    const names = new Set(allTags.map((t) => t.name));
    for (const t of selectedTags) names.add(t);
    return [...names];
  }, [allTags, selectedTags]);

  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  }

  function addCustomTag() {
    const tag = newTag.trim();
    if (!tag) return;
    if (!selectedTags.includes(tag)) setSelectedTags((prev) => [...prev, tag]);
    setNewTag('');
  }

  async function handleSave() {
    if (!name.trim()) {
      Alert.alert('Name required', 'Please enter a name.');
      return;
    }
    setSaving(true);
    const input = {
      name: name.trim(),
      role: role.trim() || null,
      company: company.trim() || null,
      howWeMet: howWeMet.trim() || null,
      email: email.trim() || null,
      linkedin: linkedin.trim() || null,
      notes: notes.trim() || null,
      category,
      status: 'Active',
      tags: selectedTags,
    };

    try {
      if (editing) {
        await update.mutateAsync({ id: editing.id, input });
      } else {
        await create.mutateAsync(input);
      }
      router.back();
    } catch (e) {
      Alert.alert('Could not save', e instanceof Error ? e.message : 'Unknown error');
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
        <Text style={styles.headerTitle}>{editing ? 'Edit Contact' : 'New Contact'}</Text>
        <Pressable
          onPress={handleSave}
          disabled={saving}
          hitSlop={8}
          accessibilityLabel="Save contact"
        >
          <Text style={[styles.save, saving && { opacity: 0.5 }]}>Save</Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <SegmentedControl
            segments={[
              { value: 'business', label: 'Business' },
              { value: 'personal', label: 'Personal' },
            ]}
            value={category}
            onChange={setCategory}
          />

          <Field label="Name" value={name} onChangeText={setName} placeholder="Full name" />
          <Field label="Role" value={role} onChangeText={setRole} placeholder="e.g. Engineer" />
          <Field label="Company" value={company} onChangeText={setCompany} placeholder="e.g. Shopify" />
          <Field
            label="How we met"
            value={howWeMet}
            onChangeText={setHowWeMet}
            placeholder="e.g. NeurIPS 2025"
          />
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="name@example.com"
            keyboardType="email-address"
          />
          <Field
            label="LinkedIn"
            value={linkedin}
            onChangeText={setLinkedin}
            placeholder="linkedin.com/in/..."
          />

          <View style={styles.field}>
            <Text style={styles.label}>Tags</Text>
            <View style={styles.tagWrap}>
              {tagOptions.map((tag) => (
                <TagChip
                  key={tag}
                  label={tag}
                  onPress={() => toggleTag(tag)}
                  selected={selectedTags.includes(tag)}
                />
              ))}
            </View>
            <View style={styles.tagInputRow}>
              <TextInput
                value={newTag}
                onChangeText={setNewTag}
                placeholder="Add a tag"
                placeholderTextColor={colors.textTertiary}
                style={styles.tagInput}
                onSubmitEditing={addCustomTag}
                returnKeyType="done"
              />
              <Pressable onPress={addCustomTag} style={styles.addTag} accessibilityLabel="Add tag">
                <Ionicons name="add" size={20} color={colors.onAccent} />
              </Pressable>
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Notes</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Anything worth remembering"
              placeholderTextColor={colors.textTertiary}
              style={[styles.input, styles.multiline]}
              multiline
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

interface FieldProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'email-address';
}

function Field({ label, value, onChangeText, placeholder, keyboardType }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textTertiary}
        style={styles.input}
        keyboardType={keyboardType ?? 'default'}
        autoCapitalize={keyboardType === 'email-address' ? 'none' : 'sentences'}
        autoCorrect={false}
      />
    </View>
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
    gap: spacing.md,
    paddingBottom: spacing.xxl,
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
    height: 48,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    color: colors.text,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
  },
  multiline: {
    height: 100,
    paddingTop: spacing.md,
    textAlignVertical: 'top',
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  tagInputRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  tagInput: {
    flex: 1,
    height: 44,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    color: colors.text,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
  },
  addTag: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
