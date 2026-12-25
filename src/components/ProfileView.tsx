import { FontAwesome6 } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/Text';

import { Stripe } from '@/components/Stripe';
import { Avatar } from '@/components/ui';
import { SOCIAL_PLATFORMS } from '@/lib/options';
import { colors, spacing } from '@/lib/theme';
import type { ProfileWithLinks, SocialPlatform } from '@/lib/types';

const SOCIAL_ICONS: Record<SocialPlatform, string> = {
  instagram: 'instagram',
  tiktok: 'tiktok',
  x: 'x-twitter',
  snapchat: 'snapchat',
  linkedin: 'linkedin',
};

/**
 * Instagram-style profile header: photo with stats beside it, then name, bio,
 * family origin and social links, then action buttons passed in by the screen.
 */
export function ProfileView({
  profile,
  metroName,
  friendCount = 0,
  actions,
  wide = false,
}: {
  profile: ProfileWithLinks;
  metroName: string | null;
  friendCount?: number;
  actions?: ReactNode;
  /** Desktop web layout: big photo on the left, username, buttons and stats on the right. */
  wide?: boolean;
}) {
  const family = [profile.family_town, profile.family_state].filter(Boolean).join(', ');
  const city = metroName?.split(' & ')[0] ?? null;

  const details = (
    <>
      {profile.bio ? <Text style={s.bio}>{profile.bio}</Text> : null}
      {profile.occupation ? (
        <Text style={s.meta}>
          <FontAwesome6 name="briefcase" size={13} color={colors.muted} /> {profile.occupation}
        </Text>
      ) : null}
      {profile.university ? (
        <Text style={s.meta}>
          <FontAwesome6 name="graduation-cap" size={13} color={colors.muted} /> {profile.university}
        </Text>
      ) : null}
      {family ? (
        <Text style={s.meta}>
          <FontAwesome6 name="location-dot" size={13} color={colors.muted} /> Family from {family}, Nigeria
        </Text>
      ) : null}
      <Socials profile={profile} />
    </>
  );

  const interests =
    profile.interests.length > 0 ? (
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
    ) : null;

  if (wide) {
    return (
      <View>
        <Stripe height={4} repeats={6} style={{ marginBottom: spacing.xl }} />
        <View style={s.wideTop}>
          <View style={s.wideAvatar}>
            <Avatar url={profile.avatar_url} name={profile.display_name} size={150} />
          </View>
          <View style={{ flex: 1 }}>
            <View style={s.wideNameRow}>
              <Text style={s.wideUsername}>{profile.username}</Text>
              {actions ? <View style={s.wideActions}>{actions}</View> : null}
            </View>
            <View style={s.wideStats}>
              <InlineStat value={String(friendCount)} label={friendCount === 1 ? 'friend' : 'friends'} />
              {profile.clan ? <InlineStat value={profile.clan} label="clan" /> : null}
              {city ? (
                <Text style={s.inlineStat}>
                  <FontAwesome6 name="location-dot" size={14} color={colors.text} /> {city}
                </Text>
              ) : null}
            </View>
            <Text style={[s.name, { marginTop: 0 }]}>{profile.display_name}</Text>
            {details}
          </View>
        </View>
        {interests}
      </View>
    );
  }

  return (
    <View>
      <Stripe height={4} repeats={4} style={{ marginBottom: spacing.md }} />
      <View style={s.top}>
        <Avatar url={profile.avatar_url} name={profile.display_name} size={88} />
        <View style={s.stats}>
          <Stat value={String(friendCount)} label="Friends" />
          <Stat value={profile.clan ?? '—'} label="Clan" />
          <Stat value={metroName?.split(' & ')[0] ?? '—'} label="City" />
        </View>
      </View>

      <Text style={s.name}>{profile.display_name}</Text>
      {details}

      {actions ? <View style={s.actions}>{actions}</View> : null}

      {interests}
    </View>
  );
}

function Socials({ profile }: { profile: ProfileWithLinks }) {
  if (profile.social_links.length === 0) return null;
  return (
    <View style={s.socials}>
      {SOCIAL_PLATFORMS.filter((p) => profile.social_links.some((l) => l.platform === p.id)).map((p) => {
        const handle = profile.social_links.find((l) => l.platform === p.id)!.handle;
        return (
          <Pressable
            key={p.id}
            accessibilityRole="link"
            accessibilityLabel={`${p.label} @${handle}`}
            onPress={() => Linking.openURL(p.url(handle))}
            style={s.socialButton}
          >
            <FontAwesome6 name={SOCIAL_ICONS[p.id]} size={18} color={colors.text} />
          </Pressable>
        );
      })}
    </View>
  );
}

/** "12 friends", Instagram desktop style: bold value, plain label, on one line. */
function InlineStat({ value, label }: { value: string; label: string }) {
  return (
    <Text style={s.inlineStat}>
      <Text style={{ fontWeight: '700' }}>{value}</Text>
      {label ? ` ${label}` : ''}
    </Text>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={s.stat}>
      {/* Long values like "Houston" or "Kalabari" step down a size so they fit on web too. */}
      <Text style={[s.statValue, value.length > 6 && { fontSize: 15 }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

/** Two buttons side by side, like Instagram's "Edit profile / Share profile". */
export function ActionButton({
  title,
  onPress,
  primary = false,
}: {
  title: string;
  onPress: () => void;
  primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [s.action, primary ? s.actionPrimary : s.actionSecondary, pressed && { opacity: 0.8 }]}
    >
      <Text style={[s.actionText, { color: primary ? colors.primaryText : colors.text }]}>{title}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  wideTop: { flexDirection: 'row', alignItems: 'flex-start' },
  wideAvatar: { width: 290, alignItems: 'center', paddingRight: spacing.lg },
  wideNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  wideUsername: { fontSize: 22, fontWeight: '700', color: colors.text, letterSpacing: -0.3 },
  wideActions: { flexDirection: 'row', gap: spacing.sm, flexGrow: 1, maxWidth: 460 },
  wideStats: { flexDirection: 'row', gap: spacing.xl, marginBottom: spacing.md },
  inlineStat: { fontSize: 16, color: colors.text },
  top: { flexDirection: 'row', alignItems: 'center' },
  stats: { flex: 1, flexDirection: 'row', marginLeft: spacing.md },
  stat: { flex: 1, alignItems: 'center', paddingHorizontal: 2 },
  statValue: { fontSize: 19, lineHeight: 24, fontWeight: '800', color: colors.text, letterSpacing: -0.3 },
  statLabel: { fontSize: 13, color: colors.muted, marginTop: 2 },
  name: { fontSize: 20, fontWeight: '800', color: colors.text, letterSpacing: -0.3, marginTop: spacing.md },
  bio: { fontSize: 15, color: colors.text, marginTop: 4, lineHeight: 20 },
  meta: { fontSize: 14, color: colors.muted, marginTop: 6 },
  socials: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  socialButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  action: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  actionPrimary: { backgroundColor: colors.primary },
  actionSecondary: { backgroundColor: colors.surface },
  actionText: { fontSize: 15, fontWeight: '600' },
  section: {
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  heading: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tag: {
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: 'hidden',
    color: colors.text,
  },
});
