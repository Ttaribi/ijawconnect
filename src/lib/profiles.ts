import { supabase } from './supabase';
import type { Metro, Profile, ProfileWithLinks, SocialLink } from './types';

export async function fetchMetros(): Promise<Metro[]> {
  const { data, error } = await supabase.from('metros').select('*').order('sort_order');
  if (error) throw error;
  return data;
}

export async function fetchProfile(id: string): Promise<ProfileWithLinks | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*, social_links(platform, handle)')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data as ProfileWithLinks | null;
}

export async function fetchMembersInMetro(metroId: string, excludeId: string): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('metro_id', metroId)
    .neq('id', excludeId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return data;
}

export type ProfileInput = Omit<Profile, 'id'> & { social_links: SocialLink[] };

export async function saveProfile(userId: string, input: ProfileInput): Promise<void> {
  const { social_links, ...fields } = input;

  const { error } = await supabase.from('profiles').upsert({ id: userId, ...fields });
  if (error) throw error;

  // Replace the member's links with the current set.
  const { error: deleteError } = await supabase.from('social_links').delete().eq('user_id', userId);
  if (deleteError) throw deleteError;

  const links = social_links.filter((l) => l.handle.length > 0).map((l) => ({ ...l, user_id: userId }));
  if (links.length > 0) {
    const { error: insertError } = await supabase.from('social_links').insert(links);
    if (insertError) throw insertError;
  }
}

/** Upload a picked image into the member's folder of a public bucket and return its URL. */
export async function uploadImage(
  bucket: 'avatars' | 'event-covers',
  userId: string,
  uri: string,
  mimeType?: string | null,
): Promise<string> {
  const contentType = mimeType ?? 'image/jpeg';
  const ext = contentType.split('/')[1] ?? 'jpg';
  const path = `${userId}/${bucket === 'avatars' ? 'avatar' : 'cover'}-${Date.now()}.${ext}`;

  const body = await fetch(uri).then((res) => res.arrayBuffer());
  const { error } = await supabase.storage.from(bucket).upload(path, body, { contentType, upsert: true });
  if (error) throw error;

  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

export const uploadAvatar = (userId: string, uri: string, mimeType?: string | null) =>
  uploadImage('avatars', userId, uri, mimeType);
