import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, Headphones, MessageSquare, Plus, Send, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SupportTicket, SupportTicketStatus } from '../types/database';
import { SUPPORT_UPDATED_EVENT, supportService } from '../services/supportService';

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

function StatusPill({ status }: { status: SupportTicketStatus }) {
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

export const UserSupportPanel: React.FC = () => {
  const { currentUser, pushToast } = useApp();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [topic, setTopic] = useState(
    currentUser?.role === 'employer'
      ? 'Employer Verification & Hiring Plans'
      : 'Job Seeker Support'
  );
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyingId, setReplyingId] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    if (!currentUser) {
      setTickets([]);
      setLoading(false);
      return;
    }
    try {
      const list = await supportService.fetchUserTickets(currentUser.id, currentUser.email);
      setTickets(list);
    } catch {
      // Silently keep current state on transient load errors
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    void loadTickets();
    const onUpdated = () => void loadTickets();
    window.addEventListener(SUPPORT_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(SUPPORT_UPDATED_EVENT, onUpdated);
  }, [loadTickets]);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (message.trim().length < 10) {
      pushToast('Message too short', 'Please enter at least 10 characters.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const created = await supportService.createTicket({
        userId: currentUser.id,
        name: currentUser.fullName || 'Account User',
        email: currentUser.email,
        topic,
        message: message.trim(),
      });
      setTickets((prev) => [created, ...prev]);
      setMessage('');
      pushToast(
        'Support request sent',
        `Reference ${created.ticketReference} logged. Our team will reply shortly.`
      );
    } catch (err) {
      pushToast(
        'Could not send request',
        err instanceof Error ? err.message : 'Please try again.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleFollowUp = async (ticket: SupportTicket) => {
    if (!currentUser) return;
    const text = (replyDrafts[ticket.id] || '').trim();
    if (!text) return;
    setReplyingId(ticket.id);
    try {
      const updated = await supportService.replyToTicket({
        ticketId: ticket.id,
        senderRole: 'user',
        senderName: currentUser.fullName || ticket.name,
        senderEmail: currentUser.email,
        message: text,
        nextStatus: 'open',
      });
      setReplyDrafts((prev) => ({ ...prev, [ticket.id]: '' }));
      if (updated) {
        setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      } else {
        await loadTickets();
      }
      pushToast('Follow-up sent', `Added to ticket ${ticket.ticketReference}.`);
    } catch (err) {
      pushToast(
        'Could not send follow-up',
        err instanceof Error ? err.message : 'Please try again.',
        'error'
      );
    } finally {
      setReplyingId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* New Support Request Form */}
      <form
        onSubmit={handleCreateTicket}
        className="lg:col-span-5 min-w-0 bg-white rounded-xl border border-slate-200 p-5 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#EAF8F2] text-[#047857] flex items-center justify-center shrink-0">
            <Plus className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#102A43]">New Support Request</h2>
            <p className="text-xs text-slate-500">Replies from our team appear right here.</p>
          </div>
        </div>

        <div>
          <label htmlFor="support-topic" className="block text-xs font-semibold text-slate-600 mb-1">
            Topic
          </label>
          <select
            id="support-topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white text-[#00182D]"
          >
            <option value="Job Seeker Support">Job Seeker Support</option>
            <option value="Employer Verification & Hiring Plans">
              Employer Verification & Hiring Plans
            </option>
            <option value="Report a Listing / Trust & Safety">
              Report a Listing / Trust & Safety
            </option>
            <option value="Account & Technical Issue">Account & Technical Issue</option>
          </select>
        </div>

        <div>
          <label htmlFor="support-message" className="block text-xs font-semibold text-slate-600 mb-1">
            How can we help?
          </label>
          <textarea
            id="support-message"
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your question or issue clearly..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#00182D]"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#00E879] hover:bg-[#00D16D] disabled:opacity-60 text-[#00182D] text-sm font-semibold transition-colors"
        >
          <Send className="w-4 h-4" />
          {submitting ? 'Sending...' : 'Submit Support Request'}
        </button>
      </form>

      {/* Existing Tickets & Admin Replies */}
      <div className="lg:col-span-7 min-w-0 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#102A43] inline-flex items-center gap-2">
            <Headphones className="w-4 h-4 text-[#047857]" />
            Your Support Conversations ({tickets.length})
          </h2>
        </div>

        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            Loading conversations...
          </div>
        ) : tickets.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-1.5">
            <MessageSquare className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-[#102A43]">No support requests yet</p>
            <p className="text-xs text-slate-500">
              Send us a message using the form and our admin team will answer you here.
            </p>
          </div>
        ) : (
          tickets.map((ticket) => (
            <div
              key={ticket.id}
              className="bg-white rounded-xl border border-slate-200 overflow-hidden"
            >
              <div className="px-4 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#047857] tabular-nums">
                      {ticket.ticketReference}
                    </span>
                    <StatusPill status={ticket.status} />
                  </div>
                  <p className="text-sm font-semibold text-[#102A43] mt-0.5 break-words">
                    {ticket.topic}
                  </p>
                </div>
                <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                  {formatDateTime(ticket.createdAt)}
                </span>
              </div>

              <div className="p-4 space-y-3 bg-[#F8FAFC]">
                <div className="bg-white rounded-lg border border-slate-200 p-3 space-y-1">
                  <p className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
                    <User className="w-3 h-3" />
                    You
                  </p>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap break-words">
                    {ticket.message}
                  </p>
                </div>

                {ticket.replies.map((reply) => {
                  const isAdmin = reply.senderRole === 'admin';
                  return (
                    <div
                      key={reply.id}
                      className={`rounded-lg border p-3 space-y-1 ${
                        isAdmin
                          ? 'bg-[#EAF8F2]/60 border-emerald-200'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-[#102A43] inline-flex items-center gap-1">
                          {isAdmin ? (
                            <Headphones className="w-3 h-3 text-[#047857]" />
                          ) : (
                            <User className="w-3 h-3 text-slate-500" />
                          )}
                          {isAdmin ? `${reply.senderName} (Support Team)` : 'You'}
                        </span>
                        <span className="text-slate-400 tabular-nums">
                          {formatDateTime(reply.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 whitespace-pre-wrap break-words">
                        {reply.message}
                      </p>
                    </div>
                  );
                })}
              </div>

              {ticket.status !== 'closed' && (
                <div className="p-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={replyDrafts[ticket.id] || ''}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [ticket.id]: e.target.value }))
                    }
                    placeholder="Write a follow-up reply..."
                    className="flex-1 min-w-0 rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#00182D]"
                  />
                  <button
                    type="button"
                    disabled={replyingId === ticket.id || !(replyDrafts[ticket.id] || '').trim()}
                    onClick={() => void handleFollowUp(ticket)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#00182D] hover:bg-[#032542] disabled:opacity-50 text-white text-xs font-semibold shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Reply
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
