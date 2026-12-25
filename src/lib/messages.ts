import { supabase } from './supabase';
import type { Conversation, MemberSummary, Message } from './types';

const MEMBER_FIELDS = 'id, username, display_name, avatar_url';

const CONVERSATION_FIELDS = 'id, kind, is_group, is_public, name, description, metro_id, last_message_at';

function toConversation(c: any, myId: string): Conversation {
  const members: MemberSummary[] = (c.conversation_members ?? []).map((m: any) => m.profiles).filter(Boolean);
  return {
    id: c.id,
    kind: c.kind,
    is_group: c.is_group,
    is_public: c.is_public,
    name: c.name,
    description: c.description,
    metro_id: c.metro_id,
    last_message_at: c.last_message_at,
    members,
    member_count: c.member_count?.[0]?.count ?? members.length,
    joined: members.some((m) => m.id === myId),
    last_message: c.messages?.[0] ?? null,
  };
}

/**
 * Conversations the signed-in member belongs to, most recent activity first.
 * Channels and communities only embed a few members; DMs and group chats embed all of them.
 */
export async function fetchConversations(myId: string): Promise<Conversation[]> {
  const { data, error } = await supabase
    .from('conversations')
    .select(
      `${CONVERSATION_FIELDS},
       mine:conversation_members!inner(user_id),
       conversation_members(profiles(${MEMBER_FIELDS})),
       member_count:conversation_members(count),
       messages(body, sender_id, created_at)`,
    )
    .eq('mine.user_id', myId)
    .order('last_message_at', { ascending: false })
    .order('created_at', { referencedTable: 'messages', ascending: false })
    .limit(1, { referencedTable: 'messages' })
    .limit(30, { referencedTable: 'conversation_members' });
  if (error) throw error;
  return (data ?? []).map((c: any) => ({ ...toConversation(c, myId), joined: true }));
}

/** Public channels and communities the member hasn't joined yet. */
export async function fetchDiscoverable(myId: string): Promise<Conversation[]> {
  const { data, error } = await supabase
    .from('conversations')
    .select(`${CONVERSATION_FIELDS}, member_count:conversation_members(count), members:conversation_members(user_id)`)
    .eq('is_public', true)
    .order('kind')
    .order('name');
  if (error) throw error;
  return (data ?? [])
    .filter((c: any) => !(c.members ?? []).some((m: any) => m.user_id === myId))
    .map((c: any) => toConversation({ ...c, conversation_members: [] }, myId));
}

/** The open channel for a city, or null for cities without one (like "Other"). */
export async function fetchCityChannel(metroId: string, myId: string): Promise<Conversation | null> {
  const { data, error } = await supabase
    .from('conversations')
    .select(`${CONVERSATION_FIELDS}, member_count:conversation_members(count), members:conversation_members(user_id)`)
    .eq('kind', 'channel')
    .eq('metro_id', metroId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const joined = ((data as any).members ?? []).some((m: any) => m.user_id === myId);
  return { ...toConversation({ ...data, conversation_members: [] }, myId), joined };
}

export async function fetchConversation(id: string, myId: string): Promise<Conversation | null> {
  const { data, error } = await supabase
    .from('conversations')
    .select(
      `${CONVERSATION_FIELDS}, conversation_members(profiles(${MEMBER_FIELDS})), member_count:conversation_members(count)`,
    )
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data ? toConversation(data, myId) : null;
}

export async function joinConversation(id: string): Promise<void> {
  const { error } = await supabase.rpc('join_conversation', { conv: id });
  if (error) throw error;
}

export async function createCommunity(input: {
  name: string;
  description: string;
  isPublic: boolean;
  metroId: string | null;
  memberIds: string[];
}): Promise<string> {
  const { data, error } = await supabase.rpc('create_community', {
    community_name: input.name,
    community_description: input.description,
    public_community: input.isPublic,
    community_metro: input.metroId,
    member_ids: input.memberIds,
  });
  if (error) throw error;
  return data as string;
}

export async function fetchMessages(conversationId: string): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return data;
}

export async function sendMessage(conversationId: string, senderId: string, body: string): Promise<Message> {
  const { data, error } = await supabase
    .from('messages')
    .insert({ conversation_id: conversationId, sender_id: senderId, body })
    .select()
    .single();
  if (error) throw error;
  return data;
}

/** Calls onMessage for every new message in the conversation until the returned function is called. */
export function subscribeToMessages(conversationId: string, onMessage: (m: Message) => void): () => void {
  const channel = supabase
    .channel(`messages:${conversationId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
      (payload) => onMessage(payload.new as Message),
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

export async function getOrCreateDm(otherUserId: string): Promise<string> {
  const { data, error } = await supabase.rpc('get_or_create_dm', { other_user: otherUserId });
  if (error) throw error;
  return data as string;
}

export async function createGroupChat(name: string, memberIds: string[]): Promise<string> {
  const { data, error } = await supabase.rpc('create_group_chat', { group_name: name, member_ids: memberIds });
  if (error) throw error;
  return data as string;
}

/** Members to start a chat with, matched on username or name. */
export async function searchMembers(query: string, excludeId: string): Promise<MemberSummary[]> {
  let q = supabase.from('profiles').select(MEMBER_FIELDS).neq('id', excludeId).order('display_name').limit(30);
  const term = query.trim().replace(/[%,()]/g, '');
  if (term) q = q.or(`username.ilike.%${term}%,display_name.ilike.%${term}%`);
  const { data, error } = await q;
  if (error) throw error;
  return data;
}

/** Title for a conversation: the group name, or the other person's name. */
export function conversationTitle(c: Conversation, myId: string): string {
  if (c.kind === 'channel') return `# ${c.name ?? 'channel'}`;
  if (c.is_group) return c.name ?? 'Group chat';
  return c.members.find((m) => m.id !== myId)?.display_name ?? 'Chat';
}
