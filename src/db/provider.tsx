import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { ReactNode, useMemo } from 'react';

import { useAuth } from '@/auth/AuthProvider';
import {
  addActivity,
  completeFollowUp,
  createContact,
  CrmData,
  deleteContact,
  EMPTY,
  fetchCrmData,
  scheduleFollowUp,
  syncGoogleContacts,
  updateContact,
} from '@/db/api';
import type { Activity, Contact, FollowUp, NewContactInput, Tag } from '@/types';

const CRM_KEY = ['crm-data'];

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

export function AppDataProvider({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

function useCrmData(): { data: CrmData; isLoading: boolean; refetch: () => void } {
  const { session } = useAuth();
  const query = useQuery({
    queryKey: CRM_KEY,
    queryFn: fetchCrmData,
    enabled: Boolean(session),
  });
  return {
    data: query.data ?? EMPTY,
    isLoading: query.isLoading,
    refetch: () => void query.refetch(),
  };
}

export function useContacts(): { contacts: Contact[]; isLoading: boolean } {
  const { data, isLoading } = useCrmData();
  return { contacts: data.contacts, isLoading };
}

export function useContact(id: string | undefined): Contact | undefined {
  const { data } = useCrmData();
  return useMemo(() => data.contacts.find((c) => c.id === id), [data.contacts, id]);
}

export function useTags(): Tag[] {
  return useCrmData().data.tags;
}

export function useActivitiesFor(contactId: string | undefined): Activity[] {
  const { data } = useCrmData();
  return useMemo(
    () => data.activities.filter((a) => a.contactId === contactId),
    [data.activities, contactId],
  );
}

export function useFollowUps(): FollowUp[] {
  return useCrmData().data.followUps;
}

export function useContactActions() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: CRM_KEY });

  const create = useMutation({
    mutationFn: (input: NewContactInput) => createContact(input),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: NewContactInput }) =>
      updateContact(id, input),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteContact(id),
    onSuccess: invalidate,
  });

  const logActivity = useMutation({
    mutationFn: ({ contactId, title }: { contactId: string; title: string }) =>
      addActivity(contactId, title),
    onSuccess: invalidate,
  });

  const schedule = useMutation({
    mutationFn: (args: {
      contactId: string;
      contactName: string;
      dueDate: string;
      title: string;
    }) => scheduleFollowUp(args.contactId, args.contactName, args.dueDate, args.title),
    onSuccess: invalidate,
  });

  const markDone = useMutation({
    mutationFn: (followUpId: string) => completeFollowUp(followUpId),
    onSuccess: invalidate,
  });

  const sync = useMutation({
    mutationFn: () => syncGoogleContacts(),
    onSuccess: invalidate,
  });

  return { create, update, remove, logActivity, schedule, markDone, sync };
}
