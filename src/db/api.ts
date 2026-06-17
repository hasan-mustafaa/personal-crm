import type {
  ActivityRow,
  ContactRow,
  FollowUpRow,
  TagRow,
} from '@/lib/database.types';
import { createCalendarEvent, updateCalendarEvent } from '@/lib/google/calendar';
import {
  createGoogleContact,
  fetchConnections,
  updateGoogleContact,
} from '@/lib/google/contacts';
import { supabase } from '@/lib/supabase';
import type { Activity, Contact, FollowUp, NewContactInput, Tag } from '@/types';

export interface CrmData {
  contacts: Contact[];
  tags: Tag[];
  activities: Activity[];
  followUps: FollowUp[];
}

export const EMPTY: CrmData = { contacts: [], tags: [], activities: [], followUps: [] };

async function requireUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error('Not authenticated');
  return data.user.id;
}

function mapContact(row: ContactRow, tagsByContact: Map<string, string[]>): Contact {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    company: row.company,
    howWeMet: row.how_we_met,
    email: row.email,
    linkedin: row.linkedin,
    notes: row.notes,
    category: row.category === 'personal' ? 'personal' : 'business',
    status: row.status,
    lastContactAt: row.last_contact_at,
    followUpAt: row.follow_up_at,
    tags: tagsByContact.get(row.id) ?? [],
    createdAt: row.created_at,
    googleResourceName: row.google_resource_name,
    googleEtag: row.google_etag,
  };
}

export async function fetchCrmData(): Promise<CrmData> {
  const [contactsRes, tagsRes, contactTagsRes, activitiesRes, followUpsRes] = await Promise.all([
    supabase.from('contacts').select('*').is('deleted_at', null).order('created_at', { ascending: false }),
    supabase.from('tags').select('*').order('name'),
    supabase.from('contact_tags').select('contact_id, tag_id'),
    supabase.from('activities').select('*').order('occurred_on', { ascending: false }),
    supabase.from('follow_ups').select('*').order('due_date'),
  ]);

  if (contactsRes.error) throw contactsRes.error;
  if (tagsRes.error) throw tagsRes.error;

  const tagRows = (tagsRes.data ?? []) as TagRow[];
  const tagNameById = new Map(tagRows.map((t) => [t.id, t.name]));

  const tagsByContact = new Map<string, string[]>();
  for (const link of contactTagsRes.data ?? []) {
    const name = tagNameById.get(link.tag_id);
    if (!name) continue;
    const list = tagsByContact.get(link.contact_id) ?? [];
    list.push(name);
    tagsByContact.set(link.contact_id, list);
  }

  const contacts = ((contactsRes.data ?? []) as ContactRow[]).map((c) =>
    mapContact(c, tagsByContact),
  );

  const tags: Tag[] = tagRows.map((t) => ({ id: t.id, name: t.name, color: t.color }));

  const activities: Activity[] = ((activitiesRes.data ?? []) as ActivityRow[]).map((a) => ({
    id: a.id,
    contactId: a.contact_id,
    title: a.title,
    occurredOn: a.occurred_on,
  }));

  const followUps: FollowUp[] = ((followUpsRes.data ?? []) as FollowUpRow[]).map((f) => ({
    id: f.id,
    contactId: f.contact_id,
    dueDate: f.due_date,
    title: f.title,
    status: f.status === 'done' ? 'done' : 'pending',
    googleEventId: f.google_event_id,
  }));

  return { contacts, tags, activities, followUps };
}

/** Ensures each tag name exists for the user, returning their ids. */
async function resolveTagIds(userId: string, names: string[]): Promise<string[]> {
  if (names.length === 0) return [];

  const { data: existing } = await supabase
    .from('tags')
    .select('id, name')
    .in('name', names);

  const existingByName = new Map((existing ?? []).map((t) => [t.name, t.id]));
  const missing = names.filter((n) => !existingByName.has(n));

  if (missing.length > 0) {
    const { data: inserted, error } = await supabase
      .from('tags')
      .insert(missing.map((name) => ({ user_id: userId, name })))
      .select('id, name');
    if (error) throw error;
    for (const t of inserted ?? []) existingByName.set(t.name, t.id);
  }

  return names.map((n) => existingByName.get(n)).filter((id): id is string => Boolean(id));
}

async function syncContactTags(userId: string, contactId: string, tagNames: string[]) {
  const tagIds = await resolveTagIds(userId, tagNames);
  await supabase.from('contact_tags').delete().eq('contact_id', contactId);
  if (tagIds.length > 0) {
    await supabase
      .from('contact_tags')
      .insert(tagIds.map((tag_id) => ({ contact_id: contactId, tag_id, user_id: userId })));
  }
}

export async function createContact(input: NewContactInput): Promise<string> {
  const userId = await requireUserId();

  const { data, error } = await supabase
    .from('contacts')
    .insert({
      user_id: userId,
      name: input.name,
      role: input.role ?? null,
      company: input.company ?? null,
      how_we_met: input.howWeMet ?? null,
      email: input.email ?? null,
      linkedin: input.linkedin ?? null,
      notes: input.notes ?? null,
      category: input.category,
      status: input.status ?? 'Active',
      follow_up_at: input.followUpAt ?? null,
    })
    .select('*')
    .single();

  if (error || !data) throw error ?? new Error('Failed to create contact');
  const row = data as ContactRow;

  await syncContactTags(userId, row.id, input.tags);

  // Best-effort push to Google Contacts.
  const created = await createGoogleContact(mapContact(row, new Map()));
  if (created) {
    await supabase
      .from('contacts')
      .update({ google_resource_name: created.resourceName, google_etag: created.etag })
      .eq('id', row.id);
  }

  return row.id;
}

export async function updateContact(
  id: string,
  input: NewContactInput,
): Promise<void> {
  const userId = await requireUserId();

  const { data, error } = await supabase
    .from('contacts')
    .update({
      name: input.name,
      role: input.role ?? null,
      company: input.company ?? null,
      how_we_met: input.howWeMet ?? null,
      email: input.email ?? null,
      linkedin: input.linkedin ?? null,
      notes: input.notes ?? null,
      category: input.category,
      status: input.status ?? 'Active',
      follow_up_at: input.followUpAt ?? null,
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) throw error ?? new Error('Failed to update contact');
  const row = data as ContactRow;

  await syncContactTags(userId, id, input.tags);

  if (row.google_resource_name) {
    const result = await updateGoogleContact(mapContact(row, new Map()));
    if (result) {
      await supabase.from('contacts').update({ google_etag: result.etag }).eq('id', id);
    }
  }
}

export async function deleteContact(id: string): Promise<void> {
  await supabase
    .from('contacts')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id);
}

export async function addActivity(contactId: string, title: string): Promise<void> {
  const userId = await requireUserId();
  const today = new Date().toISOString().slice(0, 10);
  await supabase
    .from('activities')
    .insert({ user_id: userId, contact_id: contactId, title, occurred_on: today });
  await supabase.from('contacts').update({ last_contact_at: today }).eq('id', contactId);
}

export async function scheduleFollowUp(
  contactId: string,
  contactName: string,
  dueDate: string,
  title: string,
): Promise<void> {
  const userId = await requireUserId();

  const eventId = await createCalendarEvent({
    summary: title,
    description: `Follow up with ${contactName}`,
    date: dueDate,
  });

  await supabase.from('follow_ups').insert({
    user_id: userId,
    contact_id: contactId,
    due_date: dueDate,
    title,
    google_event_id: eventId,
  });

  await supabase.from('contacts').update({ follow_up_at: dueDate }).eq('id', contactId);
}

export async function completeFollowUp(followUpId: string): Promise<void> {
  await supabase.from('follow_ups').update({ status: 'done' }).eq('id', followUpId);
}

export async function updateFollowUpEvent(
  followUpId: string,
  eventId: string | null,
  contactName: string,
  dueDate: string,
  title: string,
): Promise<void> {
  if (eventId) {
    await updateCalendarEvent(eventId, {
      summary: title,
      description: `Follow up with ${contactName}`,
      date: dueDate,
    });
  }
  await supabase.from('follow_ups').update({ due_date: dueDate, title }).eq('id', followUpId);
}

/**
 * Two-way Google Contacts sync:
 *  - Pull changes from People API (incremental via stored sync token).
 *  - Match on google_resource_name; insert new ones; update changed ones.
 *  - Persist the new sync token on the profile.
 */
export async function syncGoogleContacts(): Promise<{ imported: number; updated: number }> {
  const userId = await requireUserId();

  const { data: profile } = await supabase
    .from('profiles')
    .select('contacts_sync_token')
    .eq('id', userId)
    .single();

  const result = await fetchConnections(profile?.contacts_sync_token ?? null);
  if (!result) return { imported: 0, updated: 0 };

  const { data: existingRows } = await supabase
    .from('contacts')
    .select('id, google_resource_name')
    .not('google_resource_name', 'is', null);

  const byResource = new Map(
    (existingRows ?? [])
      .filter((r) => r.google_resource_name)
      .map((r) => [r.google_resource_name as string, r.id]),
  );

  let imported = 0;
  let updated = 0;

  for (const person of result.people) {
    if (!person.name) continue;
    const existingId = byResource.get(person.resourceName);

    if (existingId) {
      await supabase
        .from('contacts')
        .update({
          name: person.name,
          email: person.email ?? null,
          company: person.company ?? null,
          role: person.role ?? null,
          google_etag: person.etag,
        })
        .eq('id', existingId);
      updated += 1;
    } else {
      await supabase.from('contacts').insert({
        user_id: userId,
        name: person.name,
        email: person.email ?? null,
        company: person.company ?? null,
        role: person.role ?? null,
        category: 'business',
        google_resource_name: person.resourceName,
        google_etag: person.etag,
      });
      imported += 1;
    }
  }

  await supabase
    .from('profiles')
    .update({
      contacts_sync_token: result.nextSyncToken,
      last_contacts_sync_at: new Date().toISOString(),
    })
    .eq('id', userId);

  return { imported, updated };
}
