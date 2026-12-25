export type Metro = {
  id: string;
  name: string;
  country: string;
  sort_order: number;
};

export type SocialPlatform = 'instagram' | 'tiktok' | 'x' | 'snapchat' | 'linkedin';

export type SocialLink = {
  platform: SocialPlatform;
  handle: string;
};

export type Profile = {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  metro_id: string | null;
  family_state: string | null;
  family_town: string | null;
  clan: string | null;
  university: string | null;
  occupation: string | null;
  interests: string[];
  visibility: 'members' | 'friends';
  /** Set by the database when the profile is created. */
  created_at?: string;
};

export type ProfileWithLinks = Profile & { social_links: SocialLink[] };

export type MemberSummary = Pick<Profile, 'id' | 'username' | 'display_name' | 'avatar_url'>;

export type ConversationKind = 'dm' | 'group' | 'channel' | 'community';

export type Conversation = {
  id: string;
  kind: ConversationKind;
  is_group: boolean;
  is_public: boolean;
  name: string | null;
  description: string | null;
  metro_id: string | null;
  /** Whether the signed-in member has joined. */
  joined: boolean;
  member_count: number;
  last_message_at: string;
  members: MemberSummary[];
  last_message: { body: string; sender_id: string; created_at: string } | null;
};

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  /** Set when the message announces an event; the chat shows it as a card. */
  event_id?: string | null;
};

export type RsvpStatus = 'going' | 'interested';

export type EventItem = {
  id: string;
  organizer_id: string;
  metro_id: string;
  title: string;
  description: string | null;
  venue: string;
  starts_at: string;
  ends_at: string | null;
  cover_url: string | null;
  link_url: string | null;
  going_count: number;
  /** A few of the people going, for avatar stacks on cards. */
  going_people?: Pick<MemberSummary, 'id' | 'display_name' | 'avatar_url'>[];
};

export type EventComment = {
  id: string;
  event_id: string;
  author_id: string;
  body: string;
  created_at: string;
  author: MemberSummary | null;
};
