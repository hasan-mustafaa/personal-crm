import type { Activity, Contact, FollowUp, Tag } from '@/types';

/**
 * Seed data used before a Supabase session exists (and for local UI work).
 * Once signed in, the real data from Supabase replaces this.
 */

export const mockTags: Tag[] = [
  { id: 't-ml', name: 'ML' },
  { id: 't-robotics', name: 'Robotics' },
  { id: 't-recruiting', name: 'Recruiting' },
  { id: 't-research', name: 'Research' },
  { id: 't-friend', name: 'Friend' },
  { id: 't-mentor', name: 'Mentor' },
];

export const mockContacts: Contact[] = [
  {
    id: 'c-yohann',
    name: 'Yohann H.',
    role: 'Software Engineer',
    company: 'Shopify',
    howWeMet: 'Shopify interview',
    email: 'yohann@shopify.com',
    linkedin: 'linkedin.com/in/yohann-h',
    notes: 'Pair programming round. Great feedback on system design. Follow up re: future roles.',
    category: 'business',
    status: 'Active',
    lastContactAt: '2026-06-10',
    followUpAt: '2026-06-15',
    tags: ['ML', 'Recruiting'],
    createdAt: '2026-06-02',
  },
  {
    id: 'c-amir',
    name: 'Amir K.',
    role: 'Robotics Researcher',
    company: 'MIT CSAIL',
    howWeMet: 'NeurIPS 2025',
    email: 'amir@csail.mit.edu',
    linkedin: 'linkedin.com/in/amir-k',
    notes: 'Working on dexterous manipulation. Wants to collaborate on a paper.',
    category: 'business',
    status: 'Active',
    lastContactAt: '2026-05-28',
    followUpAt: '2026-06-20',
    tags: ['Robotics', 'Research'],
    createdAt: '2026-05-20',
  },
  {
    id: 'c-sara',
    name: 'Sara L.',
    role: 'Product Manager',
    company: 'Notion',
    howWeMet: 'Mutual friend',
    email: 'sara@notion.so',
    linkedin: null,
    notes: 'Met at a dinner party. Loves climbing.',
    category: 'personal',
    status: 'Active',
    lastContactAt: '2026-06-01',
    followUpAt: null,
    tags: ['Friend'],
    createdAt: '2026-04-12',
  },
  {
    id: 'c-david',
    name: 'David O.',
    role: 'Engineering Manager',
    company: 'Stripe',
    howWeMet: 'Former manager',
    email: 'david@stripe.com',
    linkedin: 'linkedin.com/in/david-o',
    notes: 'Great mentor. Check in quarterly.',
    category: 'business',
    status: 'Active',
    lastContactAt: '2026-03-15',
    followUpAt: '2026-06-14',
    tags: ['Mentor'],
    createdAt: '2026-01-08',
  },
];

export const mockActivities: Activity[] = [
  { id: 'a-1', contactId: 'c-yohann', title: 'Interview pair-programming round', occurredOn: '2026-06-10' },
  { id: 'a-2', contactId: 'c-yohann', title: 'Coffee chat', occurredOn: '2026-05-30' },
  { id: 'a-3', contactId: 'c-amir', title: 'Met at NeurIPS poster session', occurredOn: '2026-05-28' },
  { id: 'a-4', contactId: 'c-david', title: 'Quarterly catch-up call', occurredOn: '2026-03-15' },
];

export const mockFollowUps: FollowUp[] = [
  { id: 'f-1', contactId: 'c-david', dueDate: '2026-06-14', title: 'Quarterly check-in', status: 'pending' },
  { id: 'f-2', contactId: 'c-yohann', dueDate: '2026-06-15', title: 'Follow up on roles', status: 'pending' },
  { id: 'f-3', contactId: 'c-amir', dueDate: '2026-06-20', title: 'Paper collaboration', status: 'pending' },
];
