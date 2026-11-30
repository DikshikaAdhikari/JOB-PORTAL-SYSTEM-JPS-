import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import { env } from "../config/env.js";

let transporter: Transporter | null = null;

export const isMailConfigured = (): boolean => Boolean(env.SMTP_USER && env.SMTP_PASS);

function getTransporter(): Transporter | null {
  if (!isMailConfigured()) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    });
  }
  return transporter;
}

const escapeHtml = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Sends an email. NEVER throws: a mail problem must not break an application or status update.
 * Returns true when the message was handed to the SMTP server.
 */
export async function sendMail(to: string, subject: string, heading: string, body: string): Promise<boolean> {
  const transport = getTransporter();
  if (!transport) {
    console.warn(`[Mail] SMTP is not configured - skipped email "${subject}" to ${to}`);
    return false;
  }

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px">
<h2 style="color:#172554;margin:0 0 12px">${escapeHtml(heading)}</h2>
<p style="color:#334155;font-size:14px;line-height:1.6;white-space:pre-line">${escapeHtml(body)}</p>
<hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0"/>
<p style="color:#94a3b8;font-size:12px;margin:0">Sent by Job Portal System. You receive this because of activity on your account.</p>
</div>`;

  try {
    await transport.sendMail({
      from: env.MAIL_FROM || `"Job Portal System" <${env.SMTP_USER}>`,
      to,
      subject,
      text: `${heading}\n\n${body}`,
      html,
    });
    return true;
  } catch (error) {
    console.error(`[Mail] Failed to send "${subject}" to ${to}:`, error instanceof Error ? error.message : error);
    return false;
  }
}