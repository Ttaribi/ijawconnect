import { supabase } from './supabase';
import type { EventComment, EventItem, MemberSummary, RsvpStatus } from './types';

const toEvent = (e: any): EventItem => ({
  id: e.id,
  organizer_id: e.organizer_id,
  metro_id: e.metro_id,
  title: e.title,
  description: e.description,
  venue: e.venue,
  starts_at: e.starts_at,
  ends_at: e.ends_at ?? null,
  cover_url: e.cover_url ?? null,
  link_url: e.link_url ?? null,
  going_count: e.going?.[0]?.count ?? 0,
  going_people: (e.rsvps ?? [])
    .filter((r: any) => r.status === 'going' && r.profiles)
    .map((r: any) => r.profiles)
    .slice(0, 6),
});

/** Upcoming events everywhere, soonest first. */
export async function fetchUpcomingEvents(): Promise<EventItem[]> {
  const { data, error } = await supabase
    .from('events')
    .select('*, going:event_rsvps(count), rsvps:event_rsvps(status, profiles(id, display_name, avatar_url))')
    .eq('going.status', 'going')
    .gte('starts_at', new Date(Date.now() - 6 * 3600 * 1000).toISOString())
    .order('starts_at')
    .limit(200);
  if (error) throw error;
  return (data ?? []).map(toEvent);
}

/** Just enough to show an event inside a chat message. Null once the event is cancelled. */
export async function fetchEventSummary(id: string): Promise<Pick<EventItem, 'id' | 'title' | 'starts_at'> | null> {
  const { data, error } = await supabase.from('events').select('id, title, starts_at').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

export type EventDetail = EventItem & {
  organizer: MemberSummary | null;
  attendees: (MemberSummary & { status: RsvpStatus })[];
};

export async function fetchEvent(id: string): Promise<EventDetail | null> {
  const { data, error } = await supabase
    .from('events')
    .select(
      `*, organizer:profiles!events_organizer_id_fkey(id, username, display_name, avatar_url),
       event_rsvps(status, profiles(id, username, display_name, avatar_url))`,
    )
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const e: any = data;
  const attendees = (e.event_rsvps ?? [])
    .filter((r: any) => r.profiles)
    .map((r: any) => ({ ...r.profiles, status: r.status }));
  return {
    ...toEvent(e),
    going_count: attendees.filter((a: any) => a.status === 'going').length,
    organizer: e.organizer ?? null,
    attendees,
  };
}

export type EventInput = {
  metro_id: string;
  title: string;
  description: string | null;
  venue: string;
  starts_at: string;
  ends_at: string | null;
  cover_url: string | null;
  link_url: string | null;
};

export async function createEvent(organizerId: string, input: EventInput): Promise<string> {
  const { data, error } = await supabase
    .from('events')
    .insert({ ...input, organizer_id: organizerId })
    .select('id')
    .single();
  if (error) throw error;
  return data.id;
}

/** Organizers only; row-level security rejects anyone else. */
export async function updateEvent(id: string, input: EventInput): Promise<void> {
  const { error } = await supabase.from('events').update(input).eq('id', id);
  if (error) throw error;
}

export async function deleteEvent(id: string): Promise<void> {
  const { error } = await supabase.from('events').delete().eq('id', id);
  if (error) throw error;
}

/** Posts the event into its city's open channel. Returns false for cities without one. */
export async function shareEventToCity(id: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('share_event_to_city', { target_event: id });
  if (error) throw error;
  return data !== null;
}

/** Set the member's RSVP, or clear it with null. */
export async function setRsvp(eventId: string, userId: string, status: RsvpStatus | null): Promise<void> {
  if (status === null) {
    const { error } = await supabase.from('event_rsvps').delete().eq('event_id', eventId).eq('user_id', userId);
    if (error) throw error;
    return;
  }
  const { error } = await supabase.from('event_rsvps').upsert({ event_id: eventId, user_id: userId, status });
  if (error) throw error;
}

const COMMENT_FIELDS =
  'id, event_id, author_id, body, created_at, author:profiles(id, username, display_name, avatar_url)';

/** Oldest first, like a conversation. */
export async function fetchEventComments(eventId: string): Promise<EventComment[]> {
  const { data, error } = await supabase
    .from('event_comments')
    .select(COMMENT_FIELDS)
    .eq('event_id', eventId)
    .order('created_at')
    .limit(500);
  if (error) throw error;
  return (data ?? []) as unknown as EventComment[];
}

export async function addEventComment(eventId: string, authorId: string, body: string): Promise<EventComment> {
  const { data, error } = await supabase
    .from('event_comments')
    .insert({ event_id: eventId, author_id: authorId, body })
    .select(COMMENT_FIELDS)
    .single();
  if (error) throw error;
  return data as unknown as EventComment;
}

export async function deleteEventComment(id: string): Promise<void> {
  const { error } = await supabase.from('event_comments').delete().eq('id', id);
  if (error) throw error;
}

/**
 * Live updates for an event's comments. Inserts are filtered by event; deletes carry
 * only the row id (no event_id), so they come through unfiltered and are matched by id.
 */
export function subscribeToEventComments(
  eventId: string,
  handlers: { onInsert: () => void; onDelete: (id: string) => void },
): () => void {
  const channel = supabase
    .channel(`event_comments:${eventId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'event_comments', filter: `event_id=eq.${eventId}` },
      handlers.onInsert,
    )
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'event_comments' }, (payload: any) => {
      if (payload.old?.id) handlers.onDelete(payload.old.id);
    })
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}
