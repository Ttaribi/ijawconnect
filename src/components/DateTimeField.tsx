import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Text, TextInput } from '@/components/Text';

import { styles as ui } from '@/components/ui';
import { formatEventDate } from '@/lib/format';
import { colors, spacing } from '@/lib/theme';

const pad = (n: number) => String(n).padStart(2, '0');
const toLocalInput = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** Date and time picker: native pickers on iOS and Android, a typed field on web. */
export function DateTimeField({ label, value, onChange }: { label: string; value: Date; onChange: (d: Date) => void }) {
  const [webText, setWebText] = useState(toLocalInput(value));

  if (Platform.OS === 'ios') {
    return (
      <View style={[ui.field, s.row]}>
        <Text style={ui.label}>{label}</Text>
        <DateTimePicker
          value={value}
          mode="datetime"
          display="compact"
          minimumDate={new Date()}
          minuteInterval={15}
          themeVariant="dark"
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
        minimumDate: new Date(),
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

  // Web: type "YYYY-MM-DD HH:MM" in local time.
  return (
    <View style={ui.field}>
      <Text style={ui.label}>{label}</Text>
      <TextInput
        style={ui.input}
        value={webText}
        placeholder="2027-01-17 19:00"
        placeholderTextColor={colors.muted}
        onChangeText={(t) => {
          setWebText(t);
          const m = t.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})$/);
          if (m) onChange(new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]));
        }}
      />
      <Text style={s.hint}>{formatEventDate(value.toISOString())}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hint: { color: colors.muted, fontSize: 13, marginTop: spacing.xs },
});
