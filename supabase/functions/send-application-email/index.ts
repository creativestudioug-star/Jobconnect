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

async function sendResendEmail(params: {
  apiKey: string;
  from: string;
  to: string;
  replyTo?: string;
  subject: string;
  html: string;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: params.from,
      to: [params.to],
      ...(params.replyTo ? { reply_to: params.replyTo } : {}),
      subject: params.subject,
      html: params.html,
    }),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    id?: string;
    message?: string;
    name?: string;
  };

  if (!res.ok) {
    return {
      ok: false,
      error: payload.message || payload.name || `Resend returned HTTP ${res.status}`,
    };
  }

  return { ok: true, id: payload.id || '' };
}

function buildEmployerEmailHtml(data: {
  reference: string;
  jobTitle: string;
  companyName: string;
  jobLocation: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  applicantLocation: string;
  applicantHeadline: string;
  coverLetter: string;
  cvFileName: string;
  cvDownloadUrl: string | null;
  submittedAt: string;
}): string {
  const safeCover = data.coverLetter.trim()
    ? escapeHtml(data.coverLetter.trim()).replace(/\r?\n/g, '<br />')
    : '<span style="color:#64748b;font-style:italic;">No cover letter provided.</span>';

  const cvSection = data.cvDownloadUrl
    ? `<a href="${escapeHtml(data.cvDownloadUrl)}" style="display:inline-block;background:#08A66A;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 20px;border-radius:8px;">Download Candidate CV (${escapeHtml(data.cvFileName)})</a>
       <p style="margin:8px 0 0;font-size:12px;color:#64748b;">This private download link expires automatically in 7 days for candidate privacy.</p>`
    : `<p style="margin:0;font-size:13px;color:#334155;">Attached file: <strong>${escapeHtml(data.cvFileName)}</strong>. Log in to your Employer Dashboard on JobConnect256 to download this CV securely.</p>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>New Job Application – ${escapeHtml(data.jobTitle)} | JobConnect256</title>
</head>
<body style="margin:0;padding:0;background:#F3F6F8;font-family:'Manrope',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#102A43;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background:#00182D;padding:24px 28px;">
              <div style="font-size:20px;font-weight:700;letter-spacing:-0.02em;color:#ffffff;">JobConnect<span style="color:#00E879;">256</span></div>
              <div style="font-size:12px;color:#cbd5e1;margin-top:4px;">Connecting Talent With Opportunity</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <div style="font-size:12px;font-weight:600;color:#08A66A;text-transform:uppercase;letter-spacing:0.06em;">New Candidate Application</div>
              <h1 style="margin:6px 0 6px;font-size:20px;line-height:1.3;color:#00182D;">${escapeHtml(data.jobTitle)}</h1>
              <p style="margin:0 0 20px;font-size:13px;color:#475569;">${escapeHtml(data.companyName)} · ${escapeHtml(data.jobLocation)} · Ref: <strong>${escapeHtml(data.reference)}</strong></p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F8FAFC;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:20px;">
                <tr>
                  <td style="padding:16px 18px;font-size:13px;line-height:1.7;">
                    <div><strong>Applicant Name:</strong> ${escapeHtml(data.applicantName)}</div>
                    <div><strong>Email Address:</strong> <a href="mailto:${escapeHtml(data.applicantEmail)}" style="color:#08A66A;text-decoration:none;">${escapeHtml(data.applicantEmail)}</a></div>
                    <div><strong>Phone Number:</strong> ${escapeHtml(data.applicantPhone || 'Not provided')}</div>
                    <div><strong>Location:</strong> ${escapeHtml(data.applicantLocation || 'Uganda')}</div>
                    ${data.applicantHeadline ? `<div><strong>Headline:</strong> ${escapeHtml(data.applicantHeadline)}</div>` : ''}
                    <div><strong>Submitted:</strong> ${escapeHtml(data.submittedAt)}</div>
                  </td>
                </tr>
              </table>

              <div style="margin-bottom:22px;">
                <div style="font-size:12px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:8px;">Cover Letter</div>
                <div style="padding:14px 16px;border-radius:10px;border:1px solid #e2e8f0;background:#ffffff;font-size:13px;line-height:1.65;color:#1e293b;">
                  ${safeCover}
                </div>
              </div>

              <div style="padding:18px;border-radius:10px;background:#F4F7FA;border:1px solid #e2e8f0;text-align:left;">
                <div style="font-size:12px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:10px;">Curriculum Vitae (CV)</div>
                ${cvSection}
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;background:#F8FAFC;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;line-height:1.5;">
              You can shortlist, schedule interviews, and manage all candidates directly inside your <strong>JobConnect256 Employer Dashboard</strong>.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildApplicantConfirmationHtml(data: {
  reference: string;
  applicantName: string;
  jobTitle: string;
  companyName: string;
  jobLocation: string;
  cvFileName: string;
  submittedAt: string;
}): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Application Received – ${escapeHtml(data.jobTitle)} | JobConnect256</title>
</head>
<body style="margin:0;padding:0;background:#F3F6F8;font-family:'Manrope',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#102A43;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background:#00182D;padding:24px 28px;">
              <div style="font-size:20px;font-weight:700;letter-spacing:-0.02em;color:#ffffff;">JobConnect<span style="color:#00E879;">256</span></div>
              <div style="font-size:12px;color:#cbd5e1;margin-top:4px;">Connecting Talent With Opportunity</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <div style="font-size:12px;font-weight:600;color:#08A66A;text-transform:uppercase;letter-spacing:0.06em;">Application Confirmation</div>
              <h1 style="margin:6px 0 10px;font-size:20px;line-height:1.3;color:#00182D;">Your application has been submitted</h1>
              <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#334155;">
                Hello ${escapeHtml(data.applicantName)}, we have securely recorded your application for <strong>${escapeHtml(data.jobTitle)}</strong> at <strong>${escapeHtml(data.companyName)}</strong>.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F8FAFC;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:18px;">
                <tr>
                  <td style="padding:16px 18px;font-size:13px;line-height:1.7;">
                    <div><strong>Application Reference:</strong> ${escapeHtml(data.reference)}</div>
                    <div><strong>Position:</strong> ${escapeHtml(data.jobTitle)}</div>
                    <div><strong>Employer:</strong> ${escapeHtml(data.companyName)} (${escapeHtml(data.jobLocation)})</div>
                    <div><strong>CV Submitted:</strong> ${escapeHtml(data.cvFileName)}</div>
                    <div><strong>Date Submitted:</strong> ${escapeHtml(data.submittedAt)}</div>
                  </td>
                </tr>
              </table>
              <p style="margin:0;font-size:13px;line-height:1.6;color:#475569;">
                Track real-time shortlisting and interview updates anytime under <strong>My Applications</strong> in your JobConnect256 Job Seeker Dashboard.
              </p>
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
    'JobConnect256 Applications <onboarding@resend.dev>';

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
    applicationId?: string;
    retry?: boolean;
  };
  const applicationId = typeof body.applicationId === 'string' ? body.applicationId.trim() : '';
  const isRetry = Boolean(body.retry);

  if (!applicationId) {
    return jsonResponse({ ok: false, error: 'applicationId is required.' }, 400);
  }

  const adminClient = createClient(supabaseUrl, supabaseServiceRoleKey);

  const { data: appRow, error: appErr } = await adminClient
    .from('job_applications')
    .select('*')
    .eq('id', applicationId)
    .single();

  if (appErr || !appRow) {
    return jsonResponse({ ok: false, error: 'Application record not found.' }, 404);
  }

  const { data: jobRow, error: jobErr } = await adminClient
    .from('jobs')
    .select('id, title, location, company_id')
    .eq('id', appRow.job_id)
    .single();

  if (jobErr || !jobRow) {
    return jsonResponse({ ok: false, error: 'Associated job listing not found.' }, 404);
  }

  const { data: companyRow, error: compErr } = await adminClient
    .from('companies')
    .select('id, name, owner_user_id, email, application_email, application_email_verified, application_delivery_mode')
    .eq('id', jobRow.company_id)
    .single();

  if (compErr || !companyRow) {
    return jsonResponse({ ok: false, error: 'Employer company profile not found.' }, 404);
  }

  const { data: callerProfile } = await adminClient
    .from('profiles')
    .select('role, status')
    .eq('id', user.id)
    .maybeSingle();

  const isAdmin = callerProfile?.role === 'admin' && callerProfile?.status === 'active';
  const isEmployerOwner = companyRow.owner_user_id === user.id;
  const isApplicant = appRow.seeker_id === user.id;

  if (!isAdmin && !isEmployerOwner && !(isApplicant && !isRetry)) {
    return jsonResponse({ ok: false, error: 'You are not authorized to trigger email delivery for this application.' }, 403);
  }

  if (appRow.status === 'withdrawn') {
    return jsonResponse({ ok: false, error: 'Withdrawn applications cannot be emailed.' }, 400);
  }

  const reference =
    appRow.application_reference ||
    `JC256-${String(appRow.created_at).slice(0, 10).replace(/-/g, '')}-${String(appRow.id).replace(/-/g, '').slice(0, 6).toUpperCase()}`;

  const submittedAt = new Date(appRow.created_at).toUTCString();
  const deliveryMode = (companyRow.application_delivery_mode || 'both') as 'email' | 'dashboard' | 'both';
  const employerEmail = String(companyRow.application_email || companyRow.email || '').trim().toLowerCase();
  const attemptNumber = Number(appRow.email_delivery_attempts || 0) + 1;
  const nowIso = new Date().toISOString();

  // Generate 7-day expiring signed URL for private cv-documents storage
  let cvDownloadUrl: string | null = null;
  if (appRow.cv_storage_path) {
    const { data: signedData } = await adminClient.storage
      .from('cv-documents')
      .createSignedUrl(appRow.cv_storage_path, 60 * 60 * 24 * 7);
    if (signedData?.signedUrl) {
      cvDownloadUrl = signedData.signedUrl;
    }
  }

  let employerDeliveryStatus: 'sent' | 'failed' | 'skipped' = 'skipped';
  let employerDeliveryError: string | null = null;

  if (deliveryMode === 'dashboard') {
    employerDeliveryStatus = 'skipped';
    await adminClient.from('application_email_logs').insert({
      application_id: appRow.id,
      recipient_email: employerEmail || 'dashboard-only',
      recipient_role: 'employer',
      delivery_status: 'skipped',
      error_message: 'Employer delivery preference is set to Dashboard Only.',
      attempt_number: attemptNumber,
    });
  } else if (!resendApiKey) {
    employerDeliveryStatus = 'failed';
    employerDeliveryError = 'RESEND_API_KEY is not configured in Supabase Edge Function secrets.';
    await adminClient.from('application_email_logs').insert({
      application_id: appRow.id,
      recipient_email: employerEmail || 'unconfigured',
      recipient_role: 'employer',
      delivery_status: 'failed',
      error_message: employerDeliveryError,
      attempt_number: attemptNumber,
    });
  } else if (!isValidEmail(employerEmail)) {
    employerDeliveryStatus = 'failed';
    employerDeliveryError = 'Employer application email address is invalid or missing.';
    await adminClient.from('application_email_logs').insert({
      application_id: appRow.id,
      recipient_email: employerEmail || 'missing',
      recipient_role: 'employer',
      delivery_status: 'failed',
      error_message: employerDeliveryError,
      attempt_number: attemptNumber,
    });
  } else {
    const employerHtml = buildEmployerEmailHtml({
      reference,
      jobTitle: jobRow.title,
      companyName: companyRow.name,
      jobLocation: jobRow.location,
      applicantName: appRow.seeker_name,
      applicantEmail: appRow.seeker_email,
      applicantPhone: appRow.seeker_phone || '',
      applicantLocation: appRow.seeker_location || '',
      applicantHeadline: appRow.seeker_headline || '',
      coverLetter: appRow.cover_note || '',
      cvFileName: appRow.cv_file_name,
      cvDownloadUrl,
      submittedAt,
    });

    const emailRes = await sendResendEmail({
      apiKey: resendApiKey,
      from: resendFrom,
      to: employerEmail,
      replyTo: isValidEmail(appRow.seeker_email) ? appRow.seeker_email : undefined,
      subject: `New Job Application – ${jobRow.title} | JobConnect256`,
      html: employerHtml,
    });

    if (emailRes.ok) {
      employerDeliveryStatus = 'sent';
      await adminClient.from('application_email_logs').insert({
        application_id: appRow.id,
        recipient_email: employerEmail,
        recipient_role: 'employer',
        delivery_status: 'sent',
        provider_message_id: emailRes.id,
        attempt_number: attemptNumber,
      });
    } else {
      employerDeliveryStatus = 'failed';
      employerDeliveryError = emailRes.error;
      await adminClient.from('application_email_logs').insert({
        application_id: appRow.id,
        recipient_email: employerEmail,
        recipient_role: 'employer',
        delivery_status: 'failed',
        error_message: emailRes.error,
        attempt_number: attemptNumber,
      });
    }
  }

  // Send confirmation email to applicant on initial submission if not yet sent
  let applicantConfirmationSent = Boolean(appRow.applicant_confirmation_sent);
  if (!applicantConfirmationSent && resendApiKey && isValidEmail(appRow.seeker_email)) {
    const confirmationHtml = buildApplicantConfirmationHtml({
      reference,
      applicantName: appRow.seeker_name,
      jobTitle: jobRow.title,
      companyName: companyRow.name,
      jobLocation: jobRow.location,
      cvFileName: appRow.cv_file_name,
      submittedAt,
    });

    const seekerRes = await sendResendEmail({
      apiKey: resendApiKey,
      from: resendFrom,
      to: appRow.seeker_email.trim().toLowerCase(),
      subject: `Application Received – ${jobRow.title} | JobConnect256`,
      html: confirmationHtml,
    });

    if (seekerRes.ok) {
      applicantConfirmationSent = true;
      await adminClient.from('application_email_logs').insert({
        application_id: appRow.id,
        recipient_email: appRow.seeker_email.trim().toLowerCase(),
        recipient_role: 'applicant',
        delivery_status: 'sent',
        provider_message_id: seekerRes.id,
        attempt_number: attemptNumber,
      });
    } else {
      await adminClient.from('application_email_logs').insert({
        application_id: appRow.id,
        recipient_email: appRow.seeker_email.trim().toLowerCase(),
        recipient_role: 'applicant',
        delivery_status: 'failed',
        error_message: seekerRes.error,
        attempt_number: attemptNumber,
      });
    }
  }

  await adminClient
    .from('job_applications')
    .update({
      application_reference: reference,
      email_delivery_status: employerDeliveryStatus,
      email_delivery_attempts: attemptNumber,
      email_delivery_error: employerDeliveryError,
      email_last_attempt_at: nowIso,
      ...(employerDeliveryStatus === 'sent' ? { email_sent_at: nowIso } : {}),
      applicant_confirmation_sent: applicantConfirmationSent,
    })
    .eq('id', appRow.id);

  return jsonResponse({
    ok: employerDeliveryStatus === 'sent' || employerDeliveryStatus === 'skipped',
    applicationReference: reference,
    emailDeliveryStatus: employerDeliveryStatus,
    emailDeliveryAttempts: attemptNumber,
    emailDeliveryError: employerDeliveryError,
    emailLastAttemptAt: nowIso,
    emailSentAt: employerDeliveryStatus === 'sent' ? nowIso : appRow.email_sent_at,
    applicantConfirmationSent,
  });
});
