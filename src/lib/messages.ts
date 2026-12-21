import { supabase } from './supabase';
import type { Conversation, MemberSummary, Message } from './types';

const MEMBER_FIELDS = 'id, username, display_name, avatar_url';

/** The signed-in member's conversations, most recent activity first. */
export async function fetchConversations(): Promise<Conversation[]> {
  const { data, error } = await supabase
    .from('conversations')
    .select(
      `id, is_group, name, last_message_at,
       conversation_members(profiles(${MEMBER_FIELDS})),
       messages(body, sender_id, created_at)`,
    )
    .order('last_message_at', { ascending: false })
    .order('created_at', { referencedTable: 'messages', ascending: false })
    .limit(1, { referencedTable: 'messages' });
  if (error) throw error;

  return (data ?? []).map((c: any) => ({
    id: c.id,
    is_group: c.is_group,
    name: c.name,
    last_message_at: c.last_message_at,
    members: c.conversation_members.map((m: any) => m.profiles).filter(Boolean),
    last_message: c.messages[0] ?? null,
  }));
}

export async function fetchConversation(id: string): Promise<Conversation | null> {
  const { data, error } = await supabase
    .from('conversations')
    .select(`id, is_group, name, last_message_at, conversation_members(profiles(${MEMBER_FIELDS}))`)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const c: any = data;
  return {
    id: c.id,
    is_group: c.is_group,
    name: c.name,
    last_message_at: c.last_message_at,
    members: c.conversation_members.map((m: any) => m.profiles).filter(Boolean),
    last_message: null,
  };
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
  if (c.is_group) return c.name ?? 'Group chat';
  return c.members.find((m) => m.id !== myId)?.display_name ?? 'Chat';
}
