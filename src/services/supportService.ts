import { SUPABASE_TABLES, isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import {
  CreateSupportTicketInput,
  SupportReply,
  SupportTicket,
  SupportTicketStatus,
} from '../types/database';

export const SUPPORT_UPDATED_EVENT = 'jobconnect:support-updated';
const SUPPORT_STORAGE_KEY = 'jobconnect_support_tickets_v1';

interface TicketRow {
  id: string;
  ticket_reference: string;
  user_id: string | null;
  name: string;
  email: string;
  topic: string;
  message: string;
  status: SupportTicketStatus;
  created_at: string;
  updated_at: string;
}

interface ReplyRow {
  id: string;
  ticket_id: string;
  sender_role: 'user' | 'admin';
  sender_name: string;
  sender_email: string | null;
  message: string;
  created_at: string;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sup-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function generateTicketReference(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `SUP-${num}`;
}

function emitSupportUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SUPPORT_UPDATED_EVENT));
  }
}

function isMissingTableError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string; status?: number };
  if (err.code === 'PGRST205' || err.code === '42P01' || err.status === 404) return true;
  if (
    typeof err.message === 'string' &&
    /relation .* does not exist|could not find the table|schema cache/i.test(err.message)
  ) {
    return true;
  }
  return false;
}

function readLocalTickets(): SupportTicket[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SUPPORT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SupportTicket[]) : [];
  } catch {
    return [];
  }
}

function writeLocalTickets(tickets: SupportTicket[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SUPPORT_STORAGE_KEY, JSON.stringify(tickets));
  } catch {
    // Ignore storage quota errors
  }
}

function mapReplyRow(row: ReplyRow): SupportReply {
  return {
    id: row.id,
    ticketId: row.ticket_id,
    senderRole: row.sender_role,
    senderName: row.sender_name,
    senderEmail: row.sender_email ?? undefined,
    message: row.message,
    createdAt: row.created_at,
  };
}

function mapTicketRow(row: TicketRow, replies: SupportReply[]): SupportTicket {
  return {
    id: row.id,
    ticketReference: row.ticket_reference,
    userId: row.user_id ?? undefined,
    name: row.name,
    email: row.email,
    topic: row.topic,
    message: row.message,
    status: row.status,
    replies,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function hydrateRemoteTickets(rows: TicketRow[]): Promise<SupportTicket[]> {
  if (!supabase || rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const { data: replyRows, error: replyError } = await supabase
    .from(SUPABASE_TABLES.supportTicketReplies)
    .select('*')
    .in('ticket_id', ids)
    .order('created_at', { ascending: true });

  if (replyError) {
    throw replyError;
  }

  const repliesByTicket = new Map<string, SupportReply[]>();
  for (const row of (replyRows || []) as ReplyRow[]) {
    const existing = repliesByTicket.get(row.ticket_id) || [];
    existing.push(mapReplyRow(row));
    repliesByTicket.set(row.ticket_id, existing);
  }

  return rows.map((row) => mapTicketRow(row, repliesByTicket.get(row.id) || []));
}

async function tryNotifyUser(params: {
  userId?: string;
  title: string;
  message: string;
  linkPath: string;
}): Promise<void> {
  if (!supabase || !isSupabaseConfigured || !params.userId) return;
  try {
    await supabase.from(SUPABASE_TABLES.notifications).insert({
      user_id: params.userId,
      title: params.title,
      message: params.message,
      type: 'system',
      read: false,
      link_path: params.linkPath,
    });
  } catch {
    // Non-blocking best-effort notification
  }
}

export const supportService = {
  async createTicket(input: CreateSupportTicketInput): Promise<SupportTicket> {
    const now = new Date().toISOString();
    const ticketReference = generateTicketReference();
    const cleanInput = {
      userId: input.userId,
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      topic: input.topic.trim() || 'Job Seeker Support',
      message: input.message.trim(),
    };

    if (supabase && isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from(SUPABASE_TABLES.supportTickets)
          .insert({
            ticket_reference: ticketReference,
            user_id: cleanInput.userId ?? null,
            name: cleanInput.name,
            email: cleanInput.email,
            topic: cleanInput.topic,
            message: cleanInput.message,
            status: 'open',
          })
          .select('*')
          .single();

        if (!error && data) {
          const ticket = mapTicketRow(data as TicketRow, []);
          emitSupportUpdated();
          return ticket;
        }
        if (error && !isMissingTableError(error)) {
          throw new Error(error.message || 'Could not submit your support request.');
        }
      } catch (err) {
        if (!isMissingTableError(err)) {
          throw err;
        }
      }
    }

    const ticket: SupportTicket = {
      id: generateId(),
      ticketReference,
      userId: cleanInput.userId,
      name: cleanInput.name,
      email: cleanInput.email,
      topic: cleanInput.topic,
      message: cleanInput.message,
      status: 'open',
      replies: [],
      createdAt: now,
      updatedAt: now,
    };

    const existing = readLocalTickets();
    writeLocalTickets([ticket, ...existing]);
    emitSupportUpdated();
    return ticket;
  },

  async fetchAllTickets(): Promise<SupportTicket[]> {
    if (supabase && isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from(SUPABASE_TABLES.supportTickets)
          .select('*')
          .order('updated_at', { ascending: false });

        if (!error && data) {
          return await hydrateRemoteTickets(data as TicketRow[]);
        }
        if (error && !isMissingTableError(error)) {
          throw new Error(error.message || 'Could not load support tickets.');
        }
      } catch (err) {
        if (!isMissingTableError(err)) {
          throw err;
        }
      }
    }

    return readLocalTickets().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  async fetchUserTickets(userId?: string, email?: string): Promise<SupportTicket[]> {
    const cleanEmail = email?.trim().toLowerCase();
    if (!userId && !cleanEmail) return [];

    if (supabase && isSupabaseConfigured) {
      try {
        let query = supabase
          .from(SUPABASE_TABLES.supportTickets)
          .select('*')
          .order('updated_at', { ascending: false });

        if (userId && cleanEmail) {
          query = query.or(`user_id.eq.${userId},email.ilike.${cleanEmail}`);
        } else if (userId) {
          query = query.eq('user_id', userId);
        } else if (cleanEmail) {
          query = query.ilike('email', cleanEmail);
        }

        const { data, error } = await query;
        if (!error && data) {
          return await hydrateRemoteTickets(data as TicketRow[]);
        }
        if (error && !isMissingTableError(error)) {
          throw new Error(error.message || 'Could not load your support requests.');
        }
      } catch (err) {
        if (!isMissingTableError(err)) {
          throw err;
        }
      }
    }

    return readLocalTickets()
      .filter(
        (t) =>
          (userId && t.userId === userId) ||
          (cleanEmail && t.email.trim().toLowerCase() === cleanEmail)
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  async replyToTicket(params: {
    ticketId: string;
    senderRole: 'user' | 'admin';
    senderName: string;
    senderEmail?: string;
    message: string;
    nextStatus?: SupportTicketStatus;
    recipientUserId?: string;
    recipientRole?: 'job_seeker' | 'employer';
    ticketReference?: string;
  }): Promise<SupportTicket | null> {
    const now = new Date().toISOString();
    const trimmedMessage = params.message.trim();
    if (!trimmedMessage) throw new Error('Reply message cannot be empty.');

    const targetStatus: SupportTicketStatus =
      params.nextStatus ?? (params.senderRole === 'admin' ? 'answered' : 'open');

    if (supabase && isSupabaseConfigured) {
      try {
        const { error: replyError } = await supabase
          .from(SUPABASE_TABLES.supportTicketReplies)
          .insert({
            ticket_id: params.ticketId,
            sender_role: params.senderRole,
            sender_name: params.senderName.trim() || (params.senderRole === 'admin' ? 'Support Team' : 'User'),
            sender_email: params.senderEmail?.trim().toLowerCase() ?? null,
            message: trimmedMessage,
          });

        if (!replyError) {
          if (params.senderRole === 'admin') {
            await supabase
              .from(SUPABASE_TABLES.supportTickets)
              .update({ status: targetStatus, updated_at: now })
              .eq('id', params.ticketId);

            await tryNotifyUser({
              userId: params.recipientUserId,
              title: `Support reply (${params.ticketReference || 'Ticket'})`,
              message: `${params.senderName || 'Support Team'}: ${trimmedMessage.slice(0, 120)}${trimmedMessage.length > 120 ? '…' : ''}`,
              linkPath:
                params.recipientRole === 'employer'
                  ? '/dashboard/employer'
                  : '/dashboard/seeker',
            });
          }

          const { data: ticketData } = await supabase
            .from(SUPABASE_TABLES.supportTickets)
            .select('*')
            .eq('id', params.ticketId)
            .single();

          emitSupportUpdated();
          if (ticketData) {
            const [hydrated] = await hydrateRemoteTickets([ticketData as TicketRow]);
            return hydrated || null;
          }
          return null;
        }
        if (replyError && !isMissingTableError(replyError)) {
          throw new Error(replyError.message || 'Could not send reply.');
        }
      } catch (err) {
        if (!isMissingTableError(err)) {
          throw err;
        }
      }
    }

    const tickets = readLocalTickets();
    let updatedTicket: SupportTicket | null = null;
    const nextTickets = tickets.map((t) => {
      if (t.id !== params.ticketId) return t;
      const newReply: SupportReply = {
        id: generateId(),
        ticketId: t.id,
        senderRole: params.senderRole,
        senderName:
          params.senderName.trim() || (params.senderRole === 'admin' ? 'Support Team' : t.name),
        senderEmail: params.senderEmail?.trim().toLowerCase(),
        message: trimmedMessage,
        createdAt: now,
      };
      updatedTicket = {
        ...t,
        status: targetStatus,
        replies: [...t.replies, newReply],
        updatedAt: now,
      };
      return updatedTicket;
    });

    writeLocalTickets(nextTickets);
    emitSupportUpdated();

    if (params.senderRole === 'admin' && updatedTicket) {
      await tryNotifyUser({
        userId: (updatedTicket as SupportTicket).userId,
        title: `Support reply (${(updatedTicket as SupportTicket).ticketReference})`,
        message: `${params.senderName || 'Support Team'}: ${trimmedMessage.slice(0, 120)}${trimmedMessage.length > 120 ? '…' : ''}`,
        linkPath:
          params.recipientRole === 'employer' ? '/dashboard/employer' : '/dashboard/seeker',
      });
    }

    return updatedTicket;
  },

  async updateTicketStatus(ticketId: string, status: SupportTicketStatus): Promise<void> {
    const now = new Date().toISOString();

    if (supabase && isSupabaseConfigured) {
      try {
        const { error } = await supabase
          .from(SUPABASE_TABLES.supportTickets)
          .update({ status, updated_at: now })
          .eq('id', ticketId);

        if (!error) {
          emitSupportUpdated();
          return;
        }
        if (error && !isMissingTableError(error)) {
          throw new Error(error.message || 'Could not update ticket status.');
        }
      } catch (err) {
        if (!isMissingTableError(err)) {
          throw err;
        }
      }
    }

    const tickets = readLocalTickets().map((t) =>
      t.id === ticketId ? { ...t, status, updatedAt: now } : t
    );
    writeLocalTickets(tickets);
    emitSupportUpdated();
  },

  async deleteTicket(ticketId: string): Promise<void> {
    if (supabase && isSupabaseConfigured) {
      try {
        const { error } = await supabase
          .from(SUPABASE_TABLES.supportTickets)
          .delete()
          .eq('id', ticketId);

        if (!error) {
          emitSupportUpdated();
          return;
        }
        if (error && !isMissingTableError(error)) {
          throw new Error(error.message || 'Could not delete ticket.');
        }
      } catch (err) {
        if (!isMissingTableError(err)) {
          throw err;
        }
      }
    }

    const tickets = readLocalTickets().filter((t) => t.id !== ticketId);
    writeLocalTickets(tickets);
    emitSupportUpdated();
  },

  async sendReplyEmail(params: {
    ticketId: string;
    replyMessage: string;
    adminName?: string;
  }): Promise<{ sent: boolean; reason?: string }> {
    if (!supabase || !isSupabaseConfigured) {
      return { sent: false, reason: 'Supabase is not configured.' };
    }
    try {
      const { data, error } = await supabase.functions.invoke('send-support-reply-email', {
        body: {
          ticketId: params.ticketId,
          replyMessage: params.replyMessage,
          adminName: params.adminName,
        },
      });
      if (error) {
        return {
          sent: false,
          reason: error.message || 'Email function unavailable.',
        };
      }
      const payload = (data || {}) as { ok?: boolean; reason?: string; error?: string };
      if (payload.ok) {
        return { sent: true };
      }
      return {
        sent: false,
        reason: payload.reason || payload.error || 'Email delivery not configured.',
      };
    } catch (err) {
      return {
        sent: false,
        reason: err instanceof Error ? err.message : 'Email delivery unavailable.',
      };
    }
  },
};
