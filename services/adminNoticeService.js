import Settings from '../models/settings.js';
import { escapeHtml, getEmailBranding, sendMemberEmail } from './memberMailerService.js';

// One plain address only: no names, lists or line breaks.
const isPlainEmail = (value) => /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(value);

// The "Notification emails" list in the admin settings. While it is empty, notices go to
// CONTACT_EMAIL, so messages from visitors are never lost.
async function getRecipients() {
  let listed = [];
  try {
    const settings = await Settings.findOne({ key: 'main' }).lean();
    listed = settings?.ticketEmails || [];
  } catch (error) {
    console.error('Failed to load the notification emails:', error);
  }
  const clean = (emails) => [...new Set(emails.map((email) => String(email || '').trim().toLowerCase()).filter(isPlainEmail))];
  const recipients = clean(listed);
  return recipients.length ? recipients : clean([process.env.CONTACT_EMAIL]);
}

// Black or white, whichever is easier to read on the given colour.
function readableOn(hex) {
  const [r, g, b] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 140 ? '#16302f' : '#ffffff';
}

// rows: [{ label, value, href }]. Everything is escaped here.
// The styles in the tags are for phones: full width, no border and no padding.
// Wider screens add the frame.
function renderAdminNotice({ heading, intro, rows, message, buttonText, buttonUrl }, branding) {
  const colour = branding.primaryColor;
  const brandName = escapeHtml(branding.brandName);
  const rowHtml = rows.filter(({ value }) => value).map(({ label, value, href }) => {
    const text = escapeHtml(value);
    return `
          <p style="margin:0 0 14px 0;"><span style="display:block; font-size:13px; line-height:18px; color:#6b7280;">${escapeHtml(label)}</span>${href ? `<a href="${escapeHtml(href)}" style="color:#1f2937;">${text}</a>` : text}</p>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(heading)}</title>
<style>
  @media only screen and (min-width: 600px) {
    .page { background-color: #f3f5f6 !important; padding: 32px 16px !important; }
    .card { width: 560px !important; border: 1px solid #e1e6e8 !important; border-radius: 10px !important; }
    .content { padding: 32px 36px !important; }
  }
</style>
</head>
<body style="margin:0; padding:0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
  <tr>
    <td class="page" align="center" style="padding:0;">
      <table role="presentation" class="card" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; background-color:#ffffff; border:0; border-collapse:separate;">
        <tr>
          <td class="content" align="left" style="padding:0; font-family:'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size:16px; line-height:24px; color:#1f2937; word-break:break-word;">
          <p style="margin:0 0 20px 0; font-weight:600;">${branding.logoUrl ? `<img src="${escapeHtml(branding.logoUrl)}" alt="" height="36" style="height:36px; width:auto; border:0; vertical-align:middle; margin-right:10px;">` : ''}${brandName}</p>
          <h1 style="margin:0 0 8px 0; font-size:22px; line-height:30px; font-weight:600;">${escapeHtml(heading)}</h1>
          <p style="margin:0 0 22px 0; color:#4b5563;">${escapeHtml(intro)}</p>${rowHtml}${message ? `
          <p style="margin:0 0 4px 0; font-size:13px; line-height:18px; color:#6b7280;">Message</p>
          <div style="margin:0 0 14px 0; padding-left:12px; border-left:3px solid ${colour};">${escapeHtml(message).replace(/\r?\n/g, '<br>')}</div>` : ''}${buttonUrl ? `
          <p style="margin:24px 0;"><a href="${escapeHtml(buttonUrl)}" style="display:inline-block; padding:12px 22px; border-radius:6px; background-color:${colour}; color:${readableOn(colour)}; font-weight:600; text-decoration:none;">${escapeHtml(buttonText)}</a></p>` : ''}
          <p style="margin:24px 0 0 0; font-size:13px; line-height:20px; color:#6b7280;">You get this email because your address is under Notification Emails in the ${brandName} admin settings.</p>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}

function renderText({ heading, intro, rows, message, buttonText, buttonUrl }) {
  return [
    heading,
    intro,
    rows.filter(({ value }) => value).map(({ label, value }) => `${label}: ${value}`).join('\n'),
    message && `Message:\n${message}`,
    buttonUrl && `${buttonText}: ${buttonUrl}`,
  ].filter(Boolean).join('\n\n');
}

// Sends the notice to each listed address on its own, so one bad address cannot stop the others.
// Throws only when it reached nobody.
async function sendAdminNotice({ subject, adminPath, replyTo, ...content }) {
  const recipients = await getRecipients();
  if (!recipients.length) throw new Error('No notification emails are configured.');

  const branding = await getEmailBranding();
  const adminUrl = (process.env.ADMIN_URL || '').replace(/\/$/, '');
  const notice = { ...content, buttonUrl: adminUrl ? `${adminUrl}${adminPath}` : '' };
  const mail = {
    subject,
    html: renderAdminNotice(notice, branding),
    text: renderText(notice),
    ...(replyTo && isPlainEmail(replyTo) ? { replyTo } : {}),
  };

  const results = await Promise.allSettled(recipients.map(async (to) => sendMemberEmail({ to, ...mail })));
  const failed = results.filter(({ status }) => status === 'rejected');
  failed.forEach(({ reason }) => console.error(`Failed to send "${subject}":`, reason));
  if (failed.length === results.length) throw failed[0].reason;
}

const text = (value) => String(value ?? '').trim();
const phoneLink = (phone) => (phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : '');

// The visitor's own request must not wait for these two or fail with them.
async function sendInBackground(notice) {
  try {
    await sendAdminNotice(notice);
  } catch (error) {
    console.error(`Failed to send "${notice.subject}":`, error);
  }
}

export function notifyNewApplication({ name, email, phone }) {
  return sendInBackground({
    subject: `New membership request: ${text(name)}`,
    heading: 'New membership request',
    intro: 'Someone has applied for membership. They can log in after you approve them.',
    rows: [
      { label: 'Name', value: text(name) },
      { label: 'Email (not confirmed yet)', value: text(email), href: `mailto:${text(email)}` },
      { label: 'Phone', value: text(phone), href: phoneLink(text(phone)) },
    ],
    buttonText: 'Review the request',
    adminPath: '/members',
    replyTo: text(email),
  });
}

export function notifyNewSubscriber({ firstName, lastName, email }) {
  const name = [text(firstName), text(lastName)].filter(Boolean).join(' ');
  return sendInBackground({
    subject: `New newsletter subscriber: ${name || text(email)}`,
    heading: 'New newsletter subscriber',
    intro: 'Someone has subscribed to the newsletter and confirmed their email address.',
    rows: [
      { label: 'Name', value: name },
      { label: 'Email', value: text(email), href: `mailto:${text(email)}` },
    ],
    buttonText: 'See all subscribers',
    adminPath: '/subscriptions',
    replyTo: text(email),
  });
}

// Throws when nobody could be reached, so the contact form can tell the visitor.
export function notifyNewTicket({ firstName, lastName, email, message, location }) {
  const name = `${text(firstName)} ${text(lastName)}`.trim();
  return sendAdminNotice({
    subject: `New message from ${name}`,
    heading: 'New message from the contact form',
    intro: 'Reply to this email to answer the sender.',
    rows: [
      { label: 'Name', value: name },
      { label: 'Email', value: text(email), href: `mailto:${text(email)}` },
      { label: 'Location', value: [text(location?.city), text(location?.country_name)].filter(Boolean).join(', ') },
    ],
    message: text(message),
    buttonText: 'Open the ticket',
    adminPath: '/tickets',
    replyTo: text(email),
  });
}
