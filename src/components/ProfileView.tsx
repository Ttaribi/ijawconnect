import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/ui';
import { SOCIAL_PLATFORMS } from '@/lib/options';
import { colors, spacing } from '@/lib/theme';
import type { ProfileWithLinks } from '@/lib/types';

export function ProfileView({ profile, metroName }: { profile: ProfileWithLinks; metroName: string | null }) {
  const family = [profile.family_town, profile.family_state].filter(Boolean).join(', ');

  return (
    <View>
      <View style={{ alignItems: 'center', marginBottom: spacing.lg }}>
        <Avatar url={profile.avatar_url} name={profile.display_name} size={112} />
        <Text style={s.name}>{profile.display_name}</Text>
        {metroName ? <Text style={s.muted}>Based in {metroName}</Text> : null}
      </View>

      {profile.bio ? <Text style={s.bio}>{profile.bio}</Text> : null}

      {family || profile.clan ? (
        <View style={s.section}>
          <Text style={s.heading}>Family is from</Text>
          {family ? <Text style={s.body}>{family}, Nigeria</Text> : null}
          {profile.clan ? <Text style={s.body}>{profile.clan} clan</Text> : null}
        </View>
      ) : null}

      {profile.interests.length > 0 ? (
        <View style={s.section}>
          <Text style={s.heading}>Interests</Text>
          <View style={s.tags}>
            {profile.interests.map((i) => (
              <Text key={i} style={s.tag}>
                {i}
              </Text>
            ))}
          </View>
        </View>
      ) : null}

      {profile.social_links.length > 0 ? (
        <View style={s.section}>
          <Text style={s.heading}>Socials</Text>
          {SOCIAL_PLATFORMS.filter((p) => profile.social_links.some((l) => l.platform === p.id)).map((p) => {
            const handle = profile.social_links.find((l) => l.platform === p.id)!.handle;
            return (
              <Pressable key={p.id} accessibilityRole="link" onPress={() => Linking.openURL(p.url(handle))}>
                <Text style={s.link}>
                  {p.label}: @{handle}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  name: { fontSize: 24, fontWeight: '700', color: colors.text, marginTop: spacing.sm },
  muted: { fontSize: 15, color: colors.muted, marginTop: 2 },
  bio: { fontSize: 16, color: colors.text, marginBottom: spacing.lg, textAlign: 'center' },
  section: { marginBottom: spacing.lg },
  heading: { fontSize: 13, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', marginBottom: spacing.xs },
  body: { fontSize: 16, color: colors.text },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tag: {
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: 'hidden',
    color: colors.text,
  },
  link: { fontSize: 16, color: colors.primary, paddingVertical: 4 },
});
