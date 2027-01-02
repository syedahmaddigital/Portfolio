import { env } from '../config/env.js'

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * Branded responsive 600px email shell:
 * - Clean white card on soft off-white canvas
 * - Deep navy typography (#080F1C / #334155)
 * - Cyan CTA button (#22D3EE)
 * - Existing Syed Ahmad Digital logo
 */
function renderEmailLayout({ preheader = '', heading, bodyHtml }) {
  const appUrl = env.appUrl || 'https://syedahmad.site'
  const logoUrl = `${appUrl}/sa-logo.png`

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F7FA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#080F1C;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F4F7FA;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:14px;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px 20px;border-bottom:1px solid #E2E8F0;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="padding-right:12px;vertical-align:middle;">
                    <img src="${escapeHtml(logoUrl)}" alt="Syed Ahmad Digital" width="38" height="38" style="display:block;border:0;border-radius:8px;background-color:#080F1C;padding:4px;" />
                  </td>
                  <td style="vertical-align:middle;">
                    <div style="font-size:17px;font-weight:800;letter-spacing:-0.02em;color:#080F1C;line-height:1.2;">Syed Ahmad Digital</div>
                    <div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#08647C;margin-top:2px;">Management Dashboard</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px 32px;color:#080F1C;font-size:15px;line-height:1.65;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background-color:#F8FAFC;border-top:1px solid #E2E8F0;font-size:12.5px;line-height:1.5;color:#475569;">
              <strong style="color:#080F1C;">Syed Ahmad Digital</strong><br />
              <a href="${escapeHtml(appUrl)}" style="color:#08647C;text-decoration:none;">${escapeHtml(appUrl)}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

/**
 * Sends transactional emails using Resend HTTPS API.
 * - Production (NODE_ENV=production or VERCEL=1) ALWAYS uses real https://api.resend.com/emails
 *   and NEVER allows mock email delivery.
 * - Local development skips outbound email unless ALLOW_DEV_EMAILS=true or a localhost mock is attached.
 * - Never logs raw tokens, API keys, or plaintext passwords.
 * - Never returns raw provider exceptions or secrets to the caller.
 */
export async function sendTransactionalEmail({ to, subject, html, text }) {
  const apiKey = (process.env.RESEND_API_KEY || env.mail?.resendApiKey || '').trim()
  const from = (
    process.env.EMAIL_FROM ||
    env.mail?.from ||
    'Syed Ahmad Digital <admin@auth.syedahmad.site>'
  ).trim()
  const isProd =
    process.env.NODE_ENV === 'production' ||
    env.nodeEnv === 'production' ||
    process.env.VERCEL === '1' ||
    process.env.VERCEL_ENV === 'production'
  const rawMockUrl = String(process.env.RESEND_MOCK_URL || '').trim()
  // Strictly forbid mock email URLs in production / Vercel environments
  const isLocalMock =
    !isProd && /^http:\/\/(127\.0\.0\.1|localhost):\d+\/emails$/i.test(rawMockUrl)

  if (!isProd && !env.mail?.allowDevEmails && !isLocalMock) {
    return {
      delivered: false,
      simulated: true,
      deliveryStatus: 'Test Mode (Skipped)',
      note: 'Development mode active — real email dispatch skipped.',
    }
  }

  if (!apiKey) {
    return {
      delivered: false,
      simulated: false,
      deliveryStatus: 'Not Configured',
      note: 'Email service (RESEND_API_KEY) is not configured on the server.',
    }
  }

  const endpoint = isLocalMock ? rawMockUrl : 'https://api.resend.com/emails'

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        html,
        text,
      }),
    })

    if (!res.ok) {
      return {
        delivered: false,
        simulated: false,
        deliveryStatus: 'Delivery Failed',
        note: `Email delivery could not be completed (HTTP ${res.status}).`,
      }
    }

    const data = await res.json().catch(() => ({}))
    return {
      delivered: true,
      simulated: false,
      deliveryStatus: 'Sent',
      providerId: data?.id ? String(data.id) : '',
      note: 'Email delivered via Resend.',
    }
  } catch {
    return {
      delivered: false,
      simulated: false,
      deliveryStatus: 'Delivery Failed',
      note: 'Email provider could not be reached. Please retry shortly.',
    }
  }
}

export function buildInvitationEmail({
  fullName,
  roleName,
  welcomeMessage,
  inviteUrl,
  expiryHours = env.invitationExpiryHours || 24,
}) {
  const appUrl = env.appUrl || 'https://syedahmad.site'
  const safeName = escapeHtml(fullName)
  const safeRole = escapeHtml(roleName)
  const cleanWelcome = String(welcomeMessage || '').trim()
  const safeWelcome = cleanWelcome ? escapeHtml(cleanWelcome).replace(/\r?\n/g, '<br />') : ''
  const safeUrl = escapeHtml(inviteUrl)
  const hours = Number(expiryHours) || 24

  const subject = 'Welcome to Syed Ahmad Digital — Activate Your Account'

  const textLines = [
    `Hi ${fullName},`,
    '',
    'You have been invited to join the Syed Ahmad Digital management dashboard.',
    '',
    'Your assigned role',
    roleName,
    ...(cleanWelcome ? ['', cleanWelcome] : []),
    '',
    'Please create your secure password to activate your account.',
    '',
    `Accept Invitation & Set Password: ${inviteUrl}`,
    '',
    `This invitation expires in ${hours} hours and can only be used once.`,
    '',
    'If you were not expecting this invitation, please ignore this email.',
    '',
    'Best regards,',
    'Syed Ahmad Digital',
    appUrl,
  ]

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:15px;color:#080F1C;">Hi <strong>${safeName}</strong>,</p>
    <p style="margin:0 0 18px;color:#334155;">You have been invited to join the Syed Ahmad Digital management dashboard.</p>
    <div style="margin:0 0 18px;padding:14px 18px;background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;">
      <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;color:#475569;">Your assigned role</div>
      <div style="font-size:16px;font-weight:800;color:#080F1C;margin-top:4px;">${safeRole}</div>
    </div>
    ${
      safeWelcome
        ? `<div style="margin:0 0 18px;padding:14px 18px;background-color:#F0FDFA;border-left:3px solid #22D3EE;border-radius:6px;color:#1E293B;font-size:14.5px;">${safeWelcome}</div>`
        : ''
    }
    <p style="margin:0 0 22px;color:#334155;">Please create your secure password to activate your account.</p>
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px;">
      <tr>
        <td align="center" style="border-radius:10px;background-color:#22D3EE;">
          <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 24px;font-size:14.5px;font-weight:700;color:#080F1C;text-decoration:none;border-radius:10px;">Accept Invitation &amp; Set Password</a>
        </td>
      </tr>
    </table>
    <p style="margin:0 0 12px;font-size:13.5px;color:#475569;">This invitation expires in <strong>${hours} hours</strong> and can only be used once.</p>
    <p style="margin:0 0 20px;font-size:13.5px;color:#64748B;">If you were not expecting this invitation, please ignore this email.</p>
    <p style="margin:0;color:#080F1C;font-size:14.5px;">Best regards,<br /><strong>Syed Ahmad Digital</strong></p>
  `

  return {
    subject,
    text: textLines.join('\n'),
    html: renderEmailLayout({
      preheader: `Activate your Syed Ahmad Digital dashboard account (${roleName}).`,
      heading: subject,
      bodyHtml,
    }),
  }
}

export function buildActivationConfirmationEmail({ fullName, roleName, loginUrl }) {
  const appUrl = env.appUrl || 'https://syedahmad.site'
  const safeName = escapeHtml(fullName)
  const safeRole = escapeHtml(roleName)
  const safeUrl = escapeHtml(loginUrl)
  const subject = 'Your Syed Ahmad Digital Account Is Now Active'

  const text = [
    `Hi ${fullName},`,
    '',
    'Your Syed Ahmad Digital management dashboard account has been activated successfully.',
    '',
    `Assigned role: ${roleName}`,
    '',
    `Sign in to your dashboard: ${loginUrl}`,
    '',
    'If you did not activate this account, please contact the Super Admin immediately.',
    '',
    'Best regards,',
    'Syed Ahmad Digital',
    appUrl,
  ].join('\n')

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:15px;color:#080F1C;">Hi <strong>${safeName}</strong>,</p>
    <p style="margin:0 0 18px;color:#334155;">Your Syed Ahmad Digital management dashboard account has been activated and your email is verified.</p>
    <div style="margin:0 0 20px;padding:14px 18px;background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;">
      <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;color:#475569;">Assigned Role</div>
      <div style="font-size:16px;font-weight:800;color:#080F1C;margin-top:4px;">${safeRole}</div>
    </div>
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 22px;">
      <tr>
        <td align="center" style="border-radius:10px;background-color:#22D3EE;">
          <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 24px;font-size:14.5px;font-weight:700;color:#080F1C;text-decoration:none;border-radius:10px;">Sign In to Dashboard</a>
        </td>
      </tr>
    </table>
    <p style="margin:0 0 18px;font-size:13.5px;color:#64748B;">If you did not activate this account, please contact the Super Admin immediately.</p>
    <p style="margin:0;color:#080F1C;font-size:14.5px;">Best regards,<br /><strong>Syed Ahmad Digital</strong></p>
  `

  return {
    subject,
    text,
    html: renderEmailLayout({
      preheader: 'Your Syed Ahmad Digital dashboard account is active.',
      heading: subject,
      bodyHtml,
    }),
  }
}

export function buildRoleChangeEmail({ fullName, previousRoleName, newRoleName, welcomeMessage, loginUrl }) {
  const appUrl = env.appUrl || 'https://syedahmad.site'
  const safeName = escapeHtml(fullName)
  const safePrev = escapeHtml(previousRoleName)
  const safeNew = escapeHtml(newRoleName)
  const cleanNote = String(welcomeMessage || '').trim()
  const safeNote = cleanNote ? escapeHtml(cleanNote).replace(/\r?\n/g, '<br />') : ''
  const safeUrl = escapeHtml(loginUrl)
  const subject = 'Syed Ahmad Digital — Your Dashboard Role Has Been Updated'

  const text = [
    `Hi ${fullName},`,
    '',
    'Your role in the Syed Ahmad Digital management dashboard has been updated by the Super Admin.',
    '',
    `Previous role: ${previousRoleName}`,
    `New assigned role: ${newRoleName}`,
    ...(cleanNote ? ['', cleanNote] : []),
    '',
    'Your existing password remains unchanged. You can continue signing in with your current credentials:',
    loginUrl,
    '',
    'Best regards,',
    'Syed Ahmad Digital',
    appUrl,
  ].join('\n')

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:15px;color:#080F1C;">Hi <strong>${safeName}</strong>,</p>
    <p style="margin:0 0 18px;color:#334155;">Your role in the Syed Ahmad Digital management dashboard has been updated by the Super Admin.</p>
    <div style="margin:0 0 18px;padding:14px 18px;background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;">
      <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;color:#475569;">Updated Role</div>
      <div style="font-size:15.5px;font-weight:800;color:#080F1C;margin-top:4px;">${safePrev} &rarr; ${safeNew}</div>
    </div>
    ${
      safeNote
        ? `<div style="margin:0 0 18px;padding:14px 18px;background-color:#F0FDFA;border-left:3px solid #22D3EE;border-radius:6px;color:#1E293B;font-size:14.5px;">${safeNote}</div>`
        : ''
    }
    <p style="margin:0 0 22px;color:#334155;">Your existing password remains unchanged. Sign in using your current email and password.</p>
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 22px;">
      <tr>
        <td align="center" style="border-radius:10px;background-color:#22D3EE;">
          <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 24px;font-size:14.5px;font-weight:700;color:#080F1C;text-decoration:none;border-radius:10px;">Open Admin Dashboard</a>
        </td>
      </tr>
    </table>
    <p style="margin:0;color:#080F1C;font-size:14.5px;">Best regards,<br /><strong>Syed Ahmad Digital</strong></p>
  `

  return {
    subject,
    text,
    html: renderEmailLayout({
      preheader: `Your dashboard role is now ${newRoleName}.`,
      heading: subject,
      bodyHtml,
    }),
  }
}

export function buildPasswordResetEmail({ fullName, resetCode, resetUrl }) {
  const appUrl = env.appUrl || 'https://syedahmad.site'
  const safeName = escapeHtml(fullName)
  const safeCode = escapeHtml(resetCode)
  const safeUrl = escapeHtml(resetUrl)
  const subject = 'Syed Ahmad Digital — Password Reset Request'

  const text = [
    `Hi ${fullName},`,
    '',
    'A password reset was requested for your Syed Ahmad Digital management dashboard account.',
    '',
    `Recovery code (expires in 15 minutes): ${resetCode}`,
    `Reset page: ${resetUrl}`,
    '',
    'If you did not request this, contact the Super Admin immediately.',
    '',
    'Best regards,',
    'Syed Ahmad Digital',
    appUrl,
  ].join('\n')

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:15px;color:#080F1C;">Hi <strong>${safeName}</strong>,</p>
    <p style="margin:0 0 18px;color:#334155;">A password reset was requested for your Syed Ahmad Digital management dashboard account. Use the 6-digit recovery code below within 15 minutes:</p>
    <div style="margin:0 0 20px;padding:16px 20px;background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;text-align:center;">
      <span style="font-family:monospace;font-size:26px;font-weight:800;letter-spacing:6px;color:#080F1C;">${safeCode}</span>
    </div>
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 22px;">
      <tr>
        <td align="center" style="border-radius:10px;background-color:#22D3EE;">
          <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 24px;font-size:14.5px;font-weight:700;color:#080F1C;text-decoration:none;border-radius:10px;">Reset Password</a>
        </td>
      </tr>
    </table>
    <p style="margin:0;color:#080F1C;font-size:14.5px;">Best regards,<br /><strong>Syed Ahmad Digital</strong></p>
  `

  return {
    subject,
    text,
    html: renderEmailLayout({
      preheader: 'Password reset code for Syed Ahmad Digital Dashboard.',
      heading: subject,
      bodyHtml,
    }),
  }
}
