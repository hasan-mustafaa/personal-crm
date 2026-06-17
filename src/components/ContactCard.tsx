import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { TagChip } from '@/components/TagChip';
import { colors, radius, spacing } from '@/theme';
import type { Contact } from '@/types';

interface ContactCardProps {
  contact: Contact;
  onPress: () => void;
}

export function ContactCard({ contact, onPress }: ContactCardProps) {
  const subtitle = [contact.role, contact.company].filter(Boolean).join(' · ');

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open ${contact.name}`}
      style={({ pressed }) => [styles.card, pressed && { backgroundColor: colors.surfacePressed }]}
    >
      <Avatar name={contact.name} />
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {contact.name}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
        {contact.tags.length > 0 ? (
          <View style={styles.tags}>
            {contact.tags.slice(0, 3).map((tag) => (
              <TagChip key={tag} label={tag} />
            ))}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  body: {
    flex: 1,
    gap: 3,
    justifyContent: 'center',
  },
  name: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: colors.text,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: colors.textSecondary,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
});
