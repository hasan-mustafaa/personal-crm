import { getValidGoogleAccessToken } from '@/lib/google/tokens';

const CALENDAR_BASE = 'https://www.googleapis.com/calendar/v3';

interface AllDayEventInput {
  summary: string;
  description?: string;
  /** YYYY-MM-DD */
  date: string;
}

/** Google Calendar requires the all-day `end.date` to be the day after start. */
function nextDay(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Creates an all-day event on the primary calendar.
 * Returns the created event id, or null if Google is not connected.
 */
export async function createCalendarEvent(input: AllDayEventInput): Promise<string | null> {
  const token = await getValidGoogleAccessToken();
  if (!token) return null;

  const res = await fetch(`${CALENDAR_BASE}/calendars/primary/events`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      summary: input.summary,
      description: input.description,
      start: { date: input.date },
      end: { date: nextDay(input.date) },
    }),
  });

  if (!res.ok) return null;
  const json = (await res.json()) as { id?: string };
  return json.id ?? null;
}

/** Updates an existing all-day event. Returns true on success. */
export async function updateCalendarEvent(
  eventId: string,
  input: AllDayEventInput,
): Promise<boolean> {
  const token = await getValidGoogleAccessToken();
  if (!token) return false;

  const res = await fetch(
    `${CALENDAR_BASE}/calendars/primary/events/${encodeURIComponent(eventId)}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        summary: input.summary,
        description: input.description,
        start: { date: input.date },
        end: { date: nextDay(input.date) },
      }),
    },
  );

  return res.ok;
}

/** Deletes an event. Returns true on success (or if already gone). */
export async function deleteCalendarEvent(eventId: string): Promise<boolean> {
  const token = await getValidGoogleAccessToken();
  if (!token) return false;

  const res = await fetch(
    `${CALENDAR_BASE}/calendars/primary/events/${encodeURIComponent(eventId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    },
  );

  return res.ok || res.status === 404 || res.status === 410;
}
