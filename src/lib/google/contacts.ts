import { getValidGoogleAccessToken } from '@/lib/google/tokens';
import type { Contact } from '@/types';

const PEOPLE_BASE = 'https://people.googleapis.com/v1';
const PERSON_FIELDS = 'names,emailAddresses,organizations,metadata';

export interface GooglePerson {
  resourceName: string;
  etag: string;
  name?: string;
  email?: string | null;
  company?: string | null;
  role?: string | null;
}

interface ConnectionsResponse {
  connections?: RawPerson[];
  nextPageToken?: string;
  nextSyncToken?: string;
}

interface RawPerson {
  resourceName: string;
  etag: string;
  names?: { displayName?: string }[];
  emailAddresses?: { value?: string }[];
  organizations?: { name?: string; title?: string }[];
}

function mapPerson(p: RawPerson): GooglePerson {
  return {
    resourceName: p.resourceName,
    etag: p.etag,
    name: p.names?.[0]?.displayName,
    email: p.emailAddresses?.[0]?.value ?? null,
    company: p.organizations?.[0]?.name ?? null,
    role: p.organizations?.[0]?.title ?? null,
  };
}

/**
 * Fetches connections. When `syncToken` is provided, only changed records are
 * returned (incremental sync). Returns the people plus the next sync token.
 */
export async function fetchConnections(
  syncToken?: string | null,
): Promise<{ people: GooglePerson[]; nextSyncToken: string | null } | null> {
  const token = await getValidGoogleAccessToken();
  if (!token) return null;

  const people: GooglePerson[] = [];
  let pageToken: string | undefined;
  let nextSyncToken: string | null = null;

  do {
    const params = new URLSearchParams({
      personFields: PERSON_FIELDS,
      pageSize: '200',
      requestSyncToken: 'true',
    });
    if (syncToken) params.set('syncToken', syncToken);
    if (pageToken) params.set('pageToken', pageToken);

    const res = await fetch(`${PEOPLE_BASE}/people/me/connections?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    // An expired sync token requires a full resync.
    if (res.status === 410) {
      return fetchConnections(null);
    }
    if (!res.ok) return null;

    const json = (await res.json()) as ConnectionsResponse;
    for (const c of json.connections ?? []) {
      people.push(mapPerson(c));
    }
    pageToken = json.nextPageToken;
    nextSyncToken = json.nextSyncToken ?? nextSyncToken;
  } while (pageToken);

  return { people, nextSyncToken };
}

function contactBody(contact: Contact) {
  return {
    names: [{ givenName: contact.name }],
    emailAddresses: contact.email ? [{ value: contact.email }] : undefined,
    organizations:
      contact.company || contact.role
        ? [{ name: contact.company ?? undefined, title: contact.role ?? undefined }]
        : undefined,
  };
}

/** Creates a Google contact; returns its resourceName + etag. */
export async function createGoogleContact(
  contact: Contact,
): Promise<{ resourceName: string; etag: string } | null> {
  const token = await getValidGoogleAccessToken();
  if (!token) return null;

  const res = await fetch(`${PEOPLE_BASE}/people:createContact`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(contactBody(contact)),
  });

  if (!res.ok) return null;
  const json = (await res.json()) as { resourceName: string; etag: string };
  return { resourceName: json.resourceName, etag: json.etag };
}

/**
 * Updates an existing Google contact. The etag guards against overwriting
 * concurrent changes; returns the new etag or null on conflict/failure.
 */
export async function updateGoogleContact(
  contact: Contact,
): Promise<{ etag: string } | null> {
  const token = await getValidGoogleAccessToken();
  if (!token || !contact.googleResourceName) return null;

  const res = await fetch(
    `${PEOPLE_BASE}/${contact.googleResourceName}:updateContact?updatePersonFields=names,emailAddresses,organizations`,
    {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ etag: contact.googleEtag, ...contactBody(contact) }),
    },
  );

  if (!res.ok) return null;
  const json = (await res.json()) as { etag: string };
  return { etag: json.etag };
}
