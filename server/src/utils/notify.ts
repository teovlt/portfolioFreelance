import { contactEmail, escapeHtml, layoutEmail, sendEmail } from "./email.js";

const URL_PATTERN = /^https?:\/\//;

// Emails a notification (new message, booking, review) to the contact inbox,
// one row per field; empty fields are left out. `replyTo` lets me answer the
// visitor straight from my inbox. Never throws: a failed notification must not
// fail the request that triggered it.
export const notifyByEmail = async ({
  subject,
  fields,
  replyTo,
}: {
  subject: string;
  fields: Record<string, string | number | undefined>;
  replyTo?: string;
}) => {
  try {
    const to = await contactEmail();
    if (!to) {
      console.warn("No contact inbox (CONTACT_EMAIL or the site's email) — email notification skipped");
      return;
    }

    const rows = Object.entries(fields)
      .filter(([, value]) => value !== undefined && value !== "")
      .map(([label, value]) => {
        const text = escapeHtml(String(value));
        const cell = URL_PATTERN.test(String(value)) ? `<a href="${text}">${text}</a>` : text.replace(/\n/g, "<br>");
        return `<tr>
          <td style="padding:8px 12px 8px 0;vertical-align:top;color:#78716c;font-size:13px;white-space:nowrap">${escapeHtml(label)}</td>
          <td style="padding:8px 0;font-size:14px">${cell}</td>
        </tr>`;
      })
      .join("");

    await sendEmail({
      to,
      subject,
      replyTo,
      html: layoutEmail(subject, `<table style="border-collapse:collapse;width:100%">${rows}</table>`),
    });
  } catch (err) {
    console.error("Email notification failed", err);
  }
};
