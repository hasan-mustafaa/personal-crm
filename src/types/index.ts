export type ContactCategory = 'personal' | 'business';

export interface Contact {
  id: string;
  name: string;
  role?: string | null;
  company?: string | null;
  howWeMet?: string | null;
  email?: string | null;
  linkedin?: string | null;
  notes?: string | null;
  category: ContactCategory;
  status?: string | null;
  lastContactAt?: string | null;
  followUpAt?: string | null;
  tags: string[];
  /** ISO date string for when the contact was added. */
  createdAt: string;
  /** Google People API resource name, set once synced. */
  googleResourceName?: string | null;
  googleEtag?: string | null;
}

export interface Tag {
  id: string;
  name: string;
  color?: string | null;
}

export interface Activity {
  id: string;
  contactId: string;
  title: string;
  occurredOn: string;
}

export interface FollowUp {
  id: string;
  contactId: string;
  dueDate: string;
  title: string;
  status: 'pending' | 'done';
  googleEventId?: string | null;
}

export interface NewContactInput {
  name: string;
  role?: string | null;
  company?: string | null;
  howWeMet?: string | null;
  email?: string | null;
  linkedin?: string | null;
  notes?: string | null;
  category: ContactCategory;
  status?: string | null;
  tags: string[];
  followUpAt?: string | null;
}
