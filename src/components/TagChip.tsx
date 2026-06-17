import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { colors, radius, spacing, tagColor } from '@/theme';

interface TagChipProps {
  label: string;
  /** Colored variant (used in lists/profile). When false, neutral outline. */
  colored?: boolean;
  selected?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
}

export function TagChip({ label, colored = true, selected, onPress, style }: TagChipProps) {
  const palette = tagColor(label);

  const content = (
    <Text
      style={[
        styles.text,
        colored && !onPress ? { color: palette.fg } : null,
        onPress ? { color: selected ? colors.onAccent : colors.textSecondary } : null,
      ]}
    >
      {label}
    </Text>
  );

  const containerStyle: ViewStyle = onPress
    ? {
        backgroundColor: selected ? colors.accent : colors.surfaceElevated,
        borderColor: selected ? colors.accent : colors.border,
      }
    : {
        backgroundColor: colored ? palette.bg : colors.surfaceElevated,
        borderColor: 'transparent',
      };

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={`Filter by ${label}`}
        style={({ pressed }) => [styles.chip, containerStyle, pressed && { opacity: 0.7 }, style]}
      >
        {content}
      </Pressable>
    );
  }

  return <View style={[styles.chip, containerStyle, style]}>{content}</View>;
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  text: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
});
