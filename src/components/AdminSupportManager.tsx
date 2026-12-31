import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Headphones,
  Mail,
  MessageSquare,
  Search,
  Send,
  Trash2,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SupportTicket, SupportTicketStatus } from '../types/database';
import { SUPPORT_UPDATED_EVENT, supportService } from '../services/supportService';

const QUICK_REPLIES = [
  {
    label: 'Verification Update',
    text: 'Thank you for contacting JobConnect256. Our verification team has received your inquiry and will review your URSB registration details within 24 business hours.',
  },
  {
    label: 'Account Assistance',
    text: 'Thank you for reaching out. Please confirm the email address linked to your account so we can assist you with resolving this promptly.',
  },
  {
    label: 'Listing Review',
    text: 'We take trust and safety seriously. Our moderation team is reviewing the reported listing and will take appropriate action right away.',
  },
  {
    label: 'Advertising Inquiry',
    text: 'Thank you for your interest in advertising on JobConnect256. We offer homepage banner, side-rail, and pop-up placements targeted across Uganda. Please share your preferred dates and artwork format so we can send you our rate card.',
  },
];

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-UG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function StatusBadge({ status }: { status: SupportTicketStatus }) {
  if (status === 'answered') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[#047857] text-[11px] font-semibold">
        <CheckCircle2 className="w-3 h-3" />
        Answered
      </span>
    );
  }
  if (status === 'closed') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-semibold">
        Closed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-semibold">
      <Clock className="w-3 h-3" />
      Open
    </span>
  );
}

export const AdminSupportManager: React.FC = () => {
  const { currentUser, users, pushToast } = useApp();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | SupportTicketStatus>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    try {
      const list = await supportService.fetchAllTickets();
      setTickets(list);
      setSelectedId((prev) => {
        if (prev && list.some((t) => t.id === prev)) return prev;
        return list[0]?.id ?? null;
      });
    } catch (err) {
      pushToast(
        'Could not load support tickets',
        err instanceof Error ? err.message : 'Please try again.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void loadTickets();
    const onUpdated = () => void loadTickets();
    window.addEventListener(SUPPORT_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(SUPPORT_UPDATED_EVENT, onUpdated);
  }, [loadTickets]);

  const counts = useMemo(() => {
    let open = 0;
    let answered = 0;
    let closed = 0;
    for (const t of tickets) {
      if (t.status === 'open') open += 1;
      else if (t.status === 'answered') answered += 1;
      else closed += 1;
    }
    return { total: tickets.length, open, answered, closed };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (q) {
        const hay = `${t.ticketReference} ${t.name} ${t.email} ${t.topic} ${t.message}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tickets, statusFilter, search]);

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedId) || null,
    [tickets, selectedId]
  );

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;
    setSending(true);
    try {
      const matchedUser = users.find(
        (u) =>
          (selectedTicket.userId && u.id === selectedTicket.userId) ||
          u.email.toLowerCase() === selectedTicket.email.toLowerCase()
      );
      const updated = await supportService.replyToTicket({
        ticketId: selectedTicket.id,
        senderRole: 'admin',
        senderName: currentUser?.fullName || 'Support Team',
        senderEmail: currentUser?.email,
        message: replyText.trim(),
        nextStatus: 'answered',
        recipientUserId: selectedTicket.userId || matchedUser?.id,
        recipientRole: matchedUser?.role === 'employer' ? 'employer' : 'job_seeker',
        ticketReference: selectedTicket.ticketReference,
      });

      const emailResult = await supportService.sendReplyEmail({
        ticketId: selectedTicket.id,
        replyMessage: replyText.trim(),
        adminName: currentUser?.fullName || 'Support Team',
      });

      setReplyText('');
      if (updated) {
        setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      } else {
        await loadTickets();
      }
      if (emailResult.sent) {
        pushToast(
          'Reply sent & emailed',
          `Response saved and emailed to ${selectedTicket.email}.`
        );
      } else {
        pushToast(
          'Reply saved in app',
          `Response recorded for ${selectedTicket.ticketReference}. Email delivery skipped until Resend is configured.`
        );
      }
    } catch (err) {
      pushToast(
        'Could not send reply',
        err instanceof Error ? err.message : 'Please try again.',
        'error'
      );
    } finally {
      setSending(false);
    }
  };

  const handleStatusChange = async (ticketId: string, status: SupportTicketStatus) => {
    try {
      await supportService.updateTicketStatus(ticketId, status);
      setTickets((prev) =>
        prev.map((t) => (t.id === ticketId ? { ...t, status, updatedAt: new Date().toISOString() } : t))
      );
      pushToast('Status updated', `Ticket marked as ${status}.`);
    } catch (err) {
      pushToast(
        'Could not update status',
        err instanceof Error ? err.message : 'Please try again.',
        'error'
      );
    }
  };

  const handleDelete = async (ticketId: string) => {
    try {
      await supportService.deleteTicket(ticketId);
      setConfirmDeleteId(null);
      setTickets((prev) => {
        const next = prev.filter((t) => t.id !== ticketId);
        if (selectedId === ticketId) {
          setSelectedId(next[0]?.id ?? null);
        }
        return next;
      });
      pushToast('Ticket removed', 'The support inquiry has been deleted.');
    } catch (err) {
      pushToast(
        'Could not delete ticket',
        err instanceof Error ? err.message : 'Please try again.',
        'error'
      );
    }
  };

  const buildMailtoHref = (ticket: SupportTicket) => {
    const subject = encodeURIComponent(`Re: [${ticket.ticketReference}] ${ticket.topic}`);
    const bodyText = replyText.trim()
      ? `${replyText.trim()}\n\n---\nOriginal message from ${ticket.name}:\n${ticket.message}`
      : `Hello ${ticket.name},\n\nThank you for contacting JobConnect256 regarding "${ticket.topic}".\n\n`;
    return `mailto:${ticket.email}?subject=${subject}&body=${encodeURIComponent(bodyText)}`;
  };

  return (
    <div className="space-y-5">
      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5">
          <p className="text-xs text-slate-500">Open Inquiries</p>
          <p className="text-2xl font-semibold text-amber-700 tabular-nums mt-1">{counts.open}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Awaiting admin response</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5">
          <p className="text-xs text-slate-500">Answered</p>
          <p className="text-2xl font-semibold text-[#047857] tabular-nums mt-1">
            {counts.answered}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Replied by support team</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5">
          <p className="text-xs text-slate-500">Total Tickets</p>
          <p className="text-2xl font-semibold text-[#102A43] tabular-nums mt-1">{counts.total}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">{counts.closed} closed</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-0 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference, name, email, or topic..."
            className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-sm text-[#00182D] focus:border-[#00182D] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'open', 'answered', 'closed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                statusFilter === st
                  ? 'bg-[#00182D] text-[#00E879]'
                  : 'bg-[#F3F6F8] text-slate-600 hover:bg-[#EAF0F4]'
              }`}
            >
              {st}
              {st === 'open' && counts.open > 0 ? ` (${counts.open})` : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Split Support Inbox */}
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Loading support inquiries...
        </div>
      ) : tickets.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-2">
          <Headphones className="w-9 h-9 text-slate-400 mx-auto" />
          <h2 className="text-base font-semibold text-[#102A43]">Support inbox is clear</h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Inquiries submitted from the Contact page or user dashboards will appear here so you
            can reply directly.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Ticket List */}
          <div className="lg:col-span-5 min-w-0 bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#102A43]">
                Inquiries ({filteredTickets.length})
              </h2>
            </div>
            <div className="divide-y divide-slate-100 max-h-[560px] overflow-y-auto">
              {filteredTickets.length === 0 ? (
                <p className="p-6 text-xs text-slate-500 text-center">
                  No tickets match your search or filter.
                </p>
              ) : (
                filteredTickets.map((ticket) => {
                  const isSelected = ticket.id === selectedId;
                  return (
                    <button
                      key={ticket.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(ticket.id);
                        setConfirmDeleteId(null);
                      }}
                      className={`w-full text-left px-4 py-3.5 transition-colors space-y-1.5 ${
                        isSelected
                          ? 'bg-[#EAF8F2]/60 border-l-4 border-[#047857]'
                          : 'hover:bg-slate-50 border-l-4 border-transparent'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                          {ticket.ticketReference}
                        </span>
                        <StatusBadge status={ticket.status} />
                      </div>
                      <p className="text-sm font-semibold text-[#102A43] truncate">
                        {ticket.topic}
                      </p>
                      <p className="text-xs text-slate-600 line-clamp-2">{ticket.message}</p>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 pt-0.5">
                        <span className="truncate font-medium">
                          {ticket.name} · {ticket.email}
                        </span>
                        <span className="inline-flex items-center gap-1 shrink-0 tabular-nums">
                          <MessageSquare className="w-3 h-3" />
                          {ticket.replies.length}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Ticket Thread & Admin Reply Composer */}
          <div className="lg:col-span-7 min-w-0 bg-white rounded-xl border border-slate-200 overflow-hidden">
            {!selectedTicket ? (
              <div className="p-10 text-center text-sm text-slate-500">
                Select a support inquiry to view the conversation and reply.
              </div>
            ) : (
              <div className="flex flex-col">
                {/* Header */}
                <div className="p-4 sm:p-5 border-b border-slate-200 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-[#047857] tabular-nums">
                          {selectedTicket.ticketReference}
                        </span>
                        <StatusBadge status={selectedTicket.status} />
                      </div>
                      <h2 className="text-base sm:text-lg font-semibold text-[#102A43] mt-1 break-words">
                        {selectedTicket.topic}
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5 break-all">
                        From <strong className="text-[#102A43]">{selectedTicket.name}</strong> (
                        {selectedTicket.email}) · {formatDateTime(selectedTicket.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={selectedTicket.status}
                        onChange={(e) =>
                          void handleStatusChange(
                            selectedTicket.id,
                            e.target.value as SupportTicketStatus
                          )
                        }
                        aria-label="Update ticket status"
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#102A43] bg-white"
                      >
                        <option value="open">Open</option>
                        <option value="answered">Answered</option>
                        <option value="closed">Closed</option>
                      </select>

                      {confirmDeleteId === selectedTicket.id ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleDelete(selectedTicket.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(selectedTicket.id)}
                          aria-label="Delete support ticket"
                          className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Conversation Thread */}
                <div className="p-4 sm:p-5 space-y-3.5 bg-[#F8FAFC] max-h-[380px] overflow-y-auto">
                  {/* Original Message */}
                  <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#102A43]">
                        <User className="w-3.5 h-3.5 text-slate-500" />
                        {selectedTicket.name}
                        <span className="text-slate-400 font-normal">· Initial Inquiry</span>
                      </span>
                      <span className="text-slate-400 tabular-nums">
                        {formatDateTime(selectedTicket.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed break-words">
                      {selectedTicket.message}
                    </p>
                  </div>

                  {/* Replies */}
                  {selectedTicket.replies.map((reply) => {
                    const isAdminReply = reply.senderRole === 'admin';
                    return (
                      <div
                        key={reply.id}
                        className={`rounded-xl border p-4 space-y-1.5 ${
                          isAdminReply
                            ? 'bg-[#EAF8F2]/60 border-emerald-200 sm:ml-6'
                            : 'bg-white border-slate-200 sm:mr-6'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#102A43]">
                            {isAdminReply ? (
                              <Headphones className="w-3.5 h-3.5 text-[#047857]" />
                            ) : (
                              <User className="w-3.5 h-3.5 text-slate-500" />
                            )}
                            {reply.senderName}
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                                isAdminReply
                                  ? 'bg-[#00182D] text-[#00E879]'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {isAdminReply ? 'Admin Support' : 'Requester'}
                            </span>
                          </span>
                          <span className="text-slate-400 tabular-nums">
                            {formatDateTime(reply.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed break-words">
                          {reply.message}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Reply Composer */}
                <form onSubmit={handleSendReply} className="p-4 sm:p-5 border-t border-slate-200 space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-slate-500 mr-1">
                      Quick replies:
                    </span>
                    {QUICK_REPLIES.map((tpl) => (
                      <button
                        key={tpl.label}
                        type="button"
                        onClick={() => setReplyText(tpl.text)}
                        className="px-2.5 py-1 rounded-md bg-[#F3F6F8] hover:bg-[#EAF0F4] border border-slate-200 text-[11px] font-semibold text-[#102A43] transition-colors"
                      >
                        {tpl.label}
                      </button>
                    ))}
                  </div>

                  <textarea
                    rows={4}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Write your reply to ${selectedTicket.name}...`}
                    aria-label="Admin support reply"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#00182D] focus:border-[#00182D] focus:outline-none"
                  />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <a
                      href={buildMailtoHref(selectedTicket)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#102A43] transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#047857]" />
                      Reply via Email App
                    </a>

                    <button
                      type="submit"
                      disabled={sending || !replyText.trim()}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#00E879] hover:bg-[#00D16D] disabled:opacity-50 text-[#00182D] text-sm font-semibold transition-colors"
                    >
                      <Send className="w-4 h-4" />
                      {sending ? 'Sending...' : 'Send Reply & Mark Answered'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
