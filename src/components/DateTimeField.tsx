import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { createElement } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/Text';

import { styles as ui } from '@/components/ui';
import { formatEventDate } from '@/lib/format';
import { colors, fonts, isDark, spacing } from '@/lib/theme';

const pad = (n: number) => String(n).padStart(2, '0');
const toLocalInput = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** Date and time picker: native pickers on iOS and Android, the browser's own picker on web. */
export function DateTimeField({
  label,
  value,
  onChange,
  minimumDate = new Date(),
}: {
  label: string;
  value: Date;
  onChange: (d: Date) => void;
  minimumDate?: Date;
}) {
  if (Platform.OS === 'ios') {
    return (
      <View style={[ui.field, s.row]}>
        <Text style={ui.label}>{label}</Text>
        <DateTimePicker
          value={value}
          mode="datetime"
          display="compact"
          minimumDate={minimumDate}
          minuteInterval={15}
          themeVariant={isDark ? 'dark' : 'light'}
          accentColor={colors.primary}
          onChange={(_e, d) => d && onChange(d)}
        />
      </View>
    );
  }

  if (Platform.OS === 'android') {
    const pick = () =>
      DateTimePickerAndroid.open({
        value,
        mode: 'date',
        minimumDate,
        onChange: (e, day) => {
          if (e.type !== 'set' || !day) return;
          DateTimePickerAndroid.open({
            value: day,
            mode: 'time',
            onChange: (e2, time) => {
              if (e2.type !== 'set' || !time) return;
              const d = new Date(day);
              d.setHours(time.getHours(), time.getMinutes(), 0, 0);
              onChange(d);
            },
          });
        },
      });
    return (
      <View style={ui.field}>
        <Text style={ui.label}>{label}</Text>
        <Pressable onPress={pick} style={ui.input} accessibilityRole="button">
          <Text style={{ color: colors.text, fontSize: 16 }}>{formatEventDate(value.toISOString())}</Text>
        </Pressable>
      </View>
    );
  }

  // Web: a native <input type="datetime-local">, which gives a real calendar and time picker.
  return (
    <View style={ui.field}>
      <Text style={ui.label}>{label}</Text>
      {createElement('input', {
        type: 'datetime-local',
        'aria-label': label,
        value: toLocalInput(value),
        min: toLocalInput(minimumDate),
        step: 900,
        onChange: (e: { target: { value: string } }) => {
          const m = e.target.value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
          if (m) onChange(new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]));
        },
        style: {
          fontFamily: fonts.regular,
          fontSize: 16,
          color: colors.text,
          backgroundColor: colors.surface,
          border: `1px solid ${colors.border}`,
          borderRadius: 10,
          padding: '10px 12px',
          colorScheme: 'light',
        },
      })}
      <Text style={s.hint}>{formatEventDate(value.toISOString())}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hint: { color: colors.muted, fontSize: 13, marginTop: spacing.xs },
});
