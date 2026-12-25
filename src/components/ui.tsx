import { ActivityIndicator, Image, Pressable, StyleSheet, View, type TextInputProps } from 'react-native';

import { Text, TextInput } from '@/components/Text';

import { LinearGradient } from 'expo-linear-gradient';

import { avatarGradients, colors, spacing } from '@/lib/theme';

export function Button({
  title,
  onPress,
  busy = false,
  variant = 'primary',
}: {
  title: string;
  onPress: () => void;
  busy?: boolean;
  variant?: 'primary' | 'secondary';
}) {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={busy}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.buttonPrimary : styles.buttonSecondary,
        pressed && { opacity: 0.8 },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={primary ? colors.primaryText : colors.primary} />
      ) : (
        <Text style={[styles.buttonText, { color: primary ? colors.primaryText : colors.primary }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Field({ label, style, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholderTextColor={colors.muted} style={[styles.input, style]} {...props} />
    </View>
  );
}

/** A row of tappable chips. Single-select when `multiple` is false. */
export function ChipPicker({
  label,
  options,
  selected,
  onChange,
  multiple = false,
}: {
  label: string;
  options: { id: string; label: string }[];
  selected: string[];
  onChange: (next: string[]) => void;
  multiple?: boolean;
}) {
  const toggle = (id: string) => {
    if (multiple) {
      onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);
    } else {
      onChange(selected.includes(id) ? [] : [id]);
    }
  };
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chips}>
        {options.map((o) => {
          const on = selected.includes(o.id);
          return (
            <Pressable
              key={o.id}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => toggle(o.id)}
              style={[styles.chip, on && styles.chipOn]}
            >
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Same name, same colors, every time. */
function gradientFor(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return avatarGradients[h % avatarGradients.length];
}

export function Avatar({ url, name, size = 64 }: { url: string | null; name: string; size?: number }) {
  const round = { width: size, height: size, borderRadius: size / 2 };
  if (url) return <Image source={{ uri: url }} style={round} accessibilityLabel={`${name}'s photo`} />;
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
  return (
    <LinearGradient
      colors={gradientFor(name)}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[round, styles.avatarFallback]}
    >
      <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: size / 2.6 }}>{initials || '?'}</Text>
    </LinearGradient>
  );
}

/** Overlapping faces, like "who's going". Shows up to `max` and a +N chip. */
export function AvatarStack({
  people,
  size = 28,
  max = 5,
}: {
  people: { id: string; display_name: string; avatar_url: string | null }[];
  size?: number;
  max?: number;
}) {
  const shown = people.slice(0, max);
  const extra = people.length - shown.length;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }} accessibilityLabel={`${people.length} going`}>
      {shown.map((p, i) => (
        <View key={p.id} style={[styles.stackItem, { marginLeft: i === 0 ? 0 : -size / 3, borderRadius: size }]}>
          <Avatar url={p.avatar_url} name={p.display_name} size={size} />
        </View>
      ))}
      {extra > 0 ? (
        <View
          style={[
            styles.stackItem,
            styles.stackMore,
            { marginLeft: -size / 3, width: size + 4, height: size + 4, borderRadius: size },
          ]}
        >
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: size / 2.8 }}>+{extra}</Text>
        </View>
      ) : null}
    </View>
  );
}

export const styles = StyleSheet.create({
  button: {
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginVertical: spacing.xs,
  },
  buttonPrimary: { backgroundColor: colors.primary },
  buttonSecondary: { borderWidth: 1, borderColor: colors.primary },
  buttonText: { fontSize: 16, fontWeight: '700' },
  field: { marginBottom: spacing.md },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: spacing.xs },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text, fontSize: 14 },
  chipTextOn: { color: colors.primaryText },
  avatarFallback: { alignItems: 'center', justifyContent: 'center' },
  stackItem: { borderWidth: 2, borderColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  stackMore: { backgroundColor: colors.surface },
});
