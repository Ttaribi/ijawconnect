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
  interests: string[];
  visibility: 'members' | 'friends';
};

export type ProfileWithLinks = Profile & { social_links: SocialLink[] };
