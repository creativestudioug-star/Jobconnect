import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function buildSupportReplyHtml(params: {
  recipientName: string;
  ticketReference: string;
  topic: string;
  originalMessage: string;
  replyMessage: string;
  adminName: string;
}): string {
  const safeReply = escapeHtml(params.replyMessage.trim()).replace(/\r?\n/g, '<br />');
  const safeOriginal = escapeHtml(params.originalMessage.trim()).replace(/\r?\n/g, '<br />');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Support Reply – ${escapeHtml(params.ticketReference)} | JobConnect256</title>
</head>
<body style="margin:0;padding:0;background:#F3F6F8;font-family:'Manrope',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#102A43;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background:#00182D;padding:24px 28px;">
              <div style="font-size:20px;font-weight:700;letter-spacing:-0.02em;color:#ffffff;">JobConnect<span style="color:#00E879;">256</span></div>
              <div style="font-size:12px;color:#cbd5e1;margin-top:4px;">Support Desk · Connecting Talent With Opportunity</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <div style="font-size:12px;font-weight:600;color:#047857;text-transform:uppercase;letter-spacing:0.06em;">Support Ticket Reply</div>
              <h1 style="margin:6px 0 8px;font-size:20px;line-height:1.3;color:#00182D;">${escapeHtml(params.topic)}</h1>
              <p style="margin:0 0 20px;font-size:13px;color:#475569;">Reference: <strong>${escapeHtml(params.ticketReference)}</strong></p>

              <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#1e293b;">
                Hello ${escapeHtml(params.recipientName || 'there')},
              </p>

              <div style="padding:16px 18px;border-radius:10px;border:1px solid #a7f3d0;background:#ecfdf5;font-size:14px;line-height:1.65;color:#0f172a;margin-bottom:22px;">
                ${safeReply}
              </div>

              <p style="margin:0 0 20px;font-size:13px;color:#475569;">
                Best regards,<br />
                <strong>${escapeHtml(params.adminName)}</strong> · JobConnect256 Support Team
              </p>

              <div style="padding:14px 16px;border-radius:10px;background:#F8FAFC;border:1px solid #e2e8f0;">
                <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">Your Original Message</div>
                <div style="font-size:13px;line-height:1.6;color:#475569;">${safeOriginal}</div>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;background:#F8FAFC;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;line-height:1.5;">
              If you have an account, you can also view this thread and follow up inside your <strong>JobConnect256 Dashboard → Support</strong> tab.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const resendApiKey = (Deno.env.get('RESEND_API_KEY') ?? '').trim();
  const resendFrom =
    (Deno.env.get('RESEND_FROM_EMAIL') ?? '').trim() ||
    'JobConnect256 Support <onboarding@resend.dev>';

  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
    return jsonResponse({ ok: false, error: 'Supabase Edge Function environment is incomplete.' }, 500);
  }

  const authHeader = req.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return jsonResponse({ ok: false, error: 'Missing authorization token.' }, 401);
  }

  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const {
    data: { user },
    error: authError,
  } = await userClient.auth.getUser();

  if (authError || !user) {
    return jsonResponse({ ok: false, error: 'Invalid or expired user session.' }, 401);
  }

  const adminClient = createClient(supabaseUrl, supabaseServiceRoleKey);

  const { data: callerProfile } = await adminClient
    .from('profiles')
    .select('role, status, full_name, email')
    .eq('id', user.id)
    .maybeSingle();

  if (callerProfile?.role !== 'admin' || callerProfile?.status !== 'active') {
    return jsonResponse({ ok: false, error: 'Only active administrators can send support reply emails.' }, 403);
  }

  const body = (await req.json().catch(() => ({}))) as {
    ticketId?: string;
    replyMessage?: string;
    adminName?: string;
  };

  const ticketId = typeof body.ticketId === 'string' ? body.ticketId.trim() : '';
  const replyMessage = typeof body.replyMessage === 'string' ? body.replyMessage.trim() : '';
  const adminName =
    (typeof body.adminName === 'string' && body.adminName.trim()) ||
    callerProfile?.full_name ||
    'JobConnect256 Support';

  if (!ticketId || !replyMessage) {
    return jsonResponse({ ok: false, error: 'ticketId and replyMessage are required.' }, 400);
  }

  const { data: ticket, error: ticketErr } = await adminClient
    .from('support_tickets')
    .select('id, ticket_reference, name, email, topic, message')
    .eq('id', ticketId)
    .single();

  if (ticketErr || !ticket) {
    return jsonResponse({ ok: false, error: 'Support ticket not found.' }, 404);
  }

  if (!isValidEmail(String(ticket.email || ''))) {
    return jsonResponse({ ok: false, error: 'Ticket recipient email is invalid.' }, 400);
  }

  if (!resendApiKey) {
    return jsonResponse(
      { ok: false, reason: 'RESEND_API_KEY is not configured in Supabase Edge Function secrets.' },
      200
    );
  }

  const subject = `Re: [${ticket.ticket_reference}] ${ticket.topic} — JobConnect256 Support`;
  const html = buildSupportReplyHtml({
    recipientName: String(ticket.name || ''),
    ticketReference: String(ticket.ticket_reference || ticket.id),
    topic: String(ticket.topic || 'Support Request'),
    originalMessage: String(ticket.message || ''),
    replyMessage,
    adminName,
  });

  const resendRes = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: resendFrom,
      to: [String(ticket.email).trim()],
      ...(callerProfile?.email && isValidEmail(String(callerProfile.email))
        ? { reply_to: String(callerProfile.email).trim() }
        : {}),
      subject,
      html,
    }),
  });

  const payload = (await resendRes.json().catch(() => ({}))) as {
    id?: string;
    message?: string;
    name?: string;
  };

  if (!resendRes.ok) {
    return jsonResponse(
      {
        ok: false,
        reason: payload.message || payload.name || `Resend returned HTTP ${resendRes.status}`,
      },
      200
    );
  }

  return jsonResponse({ ok: true, id: payload.id || '' }, 200);
});
