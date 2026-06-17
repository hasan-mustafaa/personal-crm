/**
 * Hand-written types mirroring `supabase/migrations/0001_init.sql`.
 * Insert types mark defaulted / nullable columns as optional.
 */

export type ProfileRow = {
  id: string;
  email: string | null;
  google_refresh_token: string | null;
  contacts_sync_token: string | null;
  calendar_id: string | null;
  last_contacts_sync_at: string | null;
  created_at: string;
};
type ProfileInsert = {
  id: string;
  email?: string | null;
  google_refresh_token?: string | null;
  contacts_sync_token?: string | null;
  calendar_id?: string | null;
  last_contacts_sync_at?: string | null;
  created_at?: string;
};
type ProfileUpdate = Partial<ProfileInsert>;

export type TagRow = {
  id: string;
  user_id: string;
  name: string;
  color: string | null;
  created_at: string;
};
type TagInsert = {
  user_id: string;
  name: string;
  id?: string;
  color?: string | null;
  created_at?: string;
};
type TagUpdate = Partial<TagInsert>;

export type ContactRow = {
  id: string;
  user_id: string;
  name: string;
  role: string | null;
  company: string | null;
  how_we_met: string | null;
  email: string | null;
  linkedin: string | null;
  notes: string | null;
  category: string;
  status: string | null;
  last_contact_at: string | null;
  follow_up_at: string | null;
  google_resource_name: string | null;
  google_etag: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};
type ContactInsert = {
  user_id: string;
  name: string;
  id?: string;
  role?: string | null;
  company?: string | null;
  how_we_met?: string | null;
  email?: string | null;
  linkedin?: string | null;
  notes?: string | null;
  category?: string;
  status?: string | null;
  last_contact_at?: string | null;
  follow_up_at?: string | null;
  google_resource_name?: string | null;
  google_etag?: string | null;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
};
type ContactUpdate = Partial<ContactInsert>;

export type ContactTagRow = {
  contact_id: string;
  tag_id: string;
  user_id: string;
};
type ContactTagInsert = ContactTagRow;
type ContactTagUpdate = Partial<ContactTagRow>;

export type ActivityRow = {
  id: string;
  user_id: string;
  contact_id: string;
  title: string;
  occurred_on: string;
  created_at: string;
};
type ActivityInsert = {
  user_id: string;
  contact_id: string;
  title: string;
  id?: string;
  occurred_on?: string;
  created_at?: string;
};
type ActivityUpdate = Partial<ActivityInsert>;

export type FollowUpRow = {
  id: string;
  user_id: string;
  contact_id: string;
  due_date: string;
  title: string;
  status: string;
  google_event_id: string | null;
  created_at: string;
};
type FollowUpInsert = {
  user_id: string;
  contact_id: string;
  due_date: string;
  title: string;
  id?: string;
  status?: string;
  google_event_id?: string | null;
  created_at?: string;
};
type FollowUpUpdate = Partial<FollowUpInsert>;

type TableShape<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export interface Database {
  public: {
    Tables: {
      profiles: TableShape<ProfileRow, ProfileInsert, ProfileUpdate>;
      tags: TableShape<TagRow, TagInsert, TagUpdate>;
      contacts: TableShape<ContactRow, ContactInsert, ContactUpdate>;
      contact_tags: TableShape<ContactTagRow, ContactTagInsert, ContactTagUpdate>;
      activities: TableShape<ActivityRow, ActivityInsert, ActivityUpdate>;
      follow_ups: TableShape<FollowUpRow, FollowUpInsert, FollowUpUpdate>;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
