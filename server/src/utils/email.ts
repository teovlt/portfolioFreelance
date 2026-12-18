import { Resend } from "resend";
import { ContactInfo } from "../models/ContactInfo.js";

// Every email of the site goes through Resend (RESEND_API_KEY), from EMAIL_FROM
// (an address on a domain verified in Resend).

export interface EmailAttachment {
  filename: string;
  content: Buffer;
}

export interface Email {
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
  // Resend accepts up to 40 MB in total, once base64-encoded
  attachments?: EmailAttachment[];
}

let resend: Resend | undefined;

export const isEmailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

// Sends an email. Throws when Resend is not configured or rejects it
export const sendEmail = async ({ to, subject, html, replyTo, attachments }: Email) => {
  const { RESEND_API_KEY, EMAIL_FROM } = process.env;
  if (!RESEND_API_KEY || !EMAIL_FROM) throw new Error("Email is not configured (RESEND_API_KEY and EMAIL_FROM)");

  resend ??= new Resend(RESEND_API_KEY);
  const { error } = await resend.emails.send({ from: EMAIL_FROM, to, subject, html, replyTo, attachments });
  if (error) throw new Error(`Resend error: ${error.message}`);
};

// Inbox that receives the site's notifications (messages, bookings, reviews):
// CONTACT_EMAIL, else the email shown on the site (Coordonnées)
export const contactEmail = async (): Promise<string | null> =>
  process.env.CONTACT_EMAIL || (await ContactInfo.findOne().lean())?.email || null;

// Inbox that receives the encrypted database backups: BACKUP_EMAIL, else the contact inbox
export const backupEmail = async (): Promise<string | null> => process.env.BACKUP_EMAIL || (await contactEmail());

export const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

// Plain layout shared by every email: a title, then the content
export const layoutEmail = (title: string, content: string) => `<!DOCTYPE html>
<html lang="fr">
<body style="margin:0;padding:24px;background:#f5f3ef;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1c1917">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;padding:28px">
    <h1 style="margin:0 0 20px;font-size:20px">${escapeHtml(title)}</h1>
    ${content}
  </div>
</body>
</html>`;
