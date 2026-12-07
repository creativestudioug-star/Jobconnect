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

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSixDigitCode(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String((arr[0] % 900000) + 100000);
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
    'JobConnect256 Security <onboarding@resend.dev>';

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

  const body = (await req.json().catch(() => ({}))) as {
    action?: 'send_code' | 'confirm_code';
    companyId?: string;
    email?: string;
    code?: string;
  };

  const action = body.action;
  const companyId = typeof body.companyId === 'string' ? body.companyId.trim() : '';
  const normalizedEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';

  if (!companyId || !isValidEmail(normalizedEmail)) {
    return jsonResponse({ ok: false, error: 'Valid companyId and email address are required.' }, 400);
  }

  const adminClient = createClient(supabaseUrl, supabaseServiceRoleKey);

  const { data: company, error: compErr } = await adminClient
    .from('companies')
    .select('id, name, owner_user_id')
    .eq('id', companyId)
    .single();

  if (compErr || !company) {
    return jsonResponse({ ok: false, error: 'Company record not found.' }, 404);
  }

  const { data: callerProfile } = await adminClient
    .from('profiles')
    .select('role, status')
    .eq('id', user.id)
    .maybeSingle();

  const isAdmin = callerProfile?.role === 'admin' && callerProfile?.status === 'active';
  if (company.owner_user_id !== user.id && !isAdmin) {
    return jsonResponse({ ok: false, error: 'Only the company owner can verify this email address.' }, 403);
  }

  if (action === 'send_code') {
    if (!resendApiKey) {
      return jsonResponse(
        {
          ok: false,
          error: 'RESEND_API_KEY is not configured in Supabase Edge Function secrets.',
        },
        200
      );
    }

    const cooldownIso = new Date(Date.now() - 45 * 1000).toISOString();
    const { data: recentCodes } = await adminClient
      .from('employer_email_verifications')
      .select('id')
      .eq('company_id', companyId)
      .gte('created_at', cooldownIso)
      .limit(1);

    if (recentCodes && recentCodes.length > 0) {
      return jsonResponse({
        ok: false,
        error: 'Please wait 45 seconds before requesting another verification code.',
      });
    }

    const code = generateSixDigitCode();
    const codeHash = await sha256Hex(`${companyId}:${normalizedEmail}:${code}`);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    const { error: insertErr } = await adminClient.from('employer_email_verifications').insert({
      company_id: companyId,
      email: normalizedEmail,
      code_hash: codeHash,
      expires_at: expiresAt,
    });

    if (insertErr) {
      return jsonResponse({ ok: false, error: insertErr.message }, 200);
    }

    await adminClient
      .from('companies')
      .update({
        application_email: normalizedEmail,
        application_email_verified: false,
        application_email_verified_at: null,
      })
      .eq('id', companyId);

    const html = `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:24px;background:#F3F6F8;font-family:'Manrope',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#102A43;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px;border:1px solid #e2e8f0;overflow:hidden;">
    <div style="background:#00182D;padding:20px 24px;color:#ffffff;font-size:18px;font-weight:700;">
      JobConnect<span style="color:#00E879;">256</span>
    </div>
    <div style="padding:24px;">
      <h2 style="margin:0 0 8px;font-size:18px;color:#00182D;">Verify Application Receiving Email</h2>
      <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#475569;">
        Enter this 6-digit verification code in your Employer Dashboard for <strong>${escapeHtml(company.name)}</strong> to confirm candidate applications should be delivered to <strong>${escapeHtml(normalizedEmail)}</strong>.
      </p>
      <div style="padding:16px;text-align:center;background:#F8FAFC;border:1px solid #cbd5e1;border-radius:10px;font-size:28px;font-weight:700;letter-spacing:0.25em;color:#00182D;">
        ${code}
      </div>
      <p style="margin:16px 0 0;font-size:12px;color:#64748b;">
        This code expires in 15 minutes. If you did not request this change, ignore this email.
      </p>
    </div>
  </div>
</body>
</html>`;

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: resendFrom,
        to: [normalizedEmail],
        subject: `Verification Code (${code}) – JobConnect256 Employer Email`,
        html,
      }),
    });

    const resendPayload = (await resendRes.json().catch(() => ({}))) as { message?: string };
    if (!resendRes.ok) {
      return jsonResponse({
        ok: false,
        error: resendPayload.message || `Unable to send verification code (HTTP ${resendRes.status}).`,
      });
    }

    return jsonResponse({ ok: true, message: `Verification code sent to ${normalizedEmail}.` });
  }

  if (action === 'confirm_code') {
    const code = typeof body.code === 'string' ? body.code.trim() : '';
    if (!/^\d{6}$/.test(code)) {
      return jsonResponse({ ok: false, error: 'Enter the 6-digit verification code.' });
    }

    const { data: latestRow } = await adminClient
      .from('employer_email_verifications')
      .select('*')
      .eq('company_id', companyId)
      .eq('email', normalizedEmail)
      .is('verified_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!latestRow) {
      return jsonResponse({ ok: false, error: 'No active verification code found. Request a new code.' });
    }

    if (new Date(latestRow.expires_at).getTime() < Date.now()) {
      return jsonResponse({ ok: false, error: 'Verification code has expired. Request a new code.' });
    }

    if (Number(latestRow.attempts || 0) >= 5) {
      return jsonResponse({ ok: false, error: 'Too many invalid attempts. Request a new verification code.' });
    }

    const expectedHash = await sha256Hex(`${companyId}:${normalizedEmail}:${code}`);
    if (expectedHash !== latestRow.code_hash) {
      await adminClient
        .from('employer_email_verifications')
        .update({ attempts: Number(latestRow.attempts || 0) + 1 })
        .eq('id', latestRow.id);

      return jsonResponse({ ok: false, error: 'Incorrect verification code. Please double-check and try again.' });
    }

    const verifiedAt = new Date().toISOString();
    await adminClient
      .from('employer_email_verifications')
      .update({ verified_at: verifiedAt })
      .eq('id', latestRow.id);

    await adminClient
      .from('companies')
      .update({
        application_email: normalizedEmail,
        application_email_verified: true,
        application_email_verified_at: verifiedAt,
      })
      .eq('id', companyId);

    return jsonResponse({
      ok: true,
      verifiedAt,
      applicationEmail: normalizedEmail,
    });
  }

  return jsonResponse({ ok: false, error: 'Unsupported action.' }, 400);
});
