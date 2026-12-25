import nodemailer from "nodemailer";

type MailAttachment = {
  filename: string;
  path: string;
  contentType?: string;
};

type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  messageId?: string;
  attachments?: MailAttachment[];
};

type GlobalMail = typeof globalThis & {
  leihnestConsumerMailer?: ReturnType<typeof nodemailer.createTransport>;
};

function parseBoolean(value: string | undefined) {
  return ["1", "true", "yes", "on"].includes((value ?? "").toLowerCase());
}

export function isMailConfigured() {
  return Boolean(process.env.LEGAL_SMTP_HOST && process.env.LEGAL_SMTP_FROM);
}

function getTransporter() {
  if (!isMailConfigured()) {
    throw new Error("MAIL_NOT_CONFIGURED");
  }

  const globalMail = globalThis as GlobalMail;
  if (globalMail.leihnestConsumerMailer) {
    return globalMail.leihnestConsumerMailer;
  }

  const port = Number(process.env.LEGAL_SMTP_PORT ?? "587");
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("INVALID_SMTP_PORT");
  }

  const user = process.env.LEGAL_SMTP_USER;
  const password = process.env.LEGAL_SMTP_PASSWORD;

  globalMail.leihnestConsumerMailer = nodemailer.createTransport({
    host: process.env.LEGAL_SMTP_HOST,
    port,
    secure: parseBoolean(process.env.LEGAL_SMTP_SECURE),
    auth: user && password ? { user, pass: password } : undefined,
    requireTLS: !parseBoolean(process.env.LEGAL_SMTP_SECURE),
    tls: { rejectUnauthorized: true, minVersion: "TLSv1.2" },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
    dnsTimeout: 10_000
  });

  return globalMail.leihnestConsumerMailer;
}

export async function sendMail(message: MailMessage) {
  const transporter = getTransporter();

  const result=await transporter.sendMail({
    from: process.env.LEGAL_SMTP_FROM,
    to: {address:message.to,name:""},
    replyTo: message.replyTo,
    messageId: message.messageId,
    subject: message.subject.replace(/[\r\n]+/g, " ").slice(0, 240),
    text: message.text,
    html: message.html,
    attachments: message.attachments
  });
  if(result.accepted.length!==1||String(result.accepted[0]).toLowerCase()!==message.to.toLowerCase())throw new Error("SMTP_NOT_ACCEPTED");
}

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function textToHtml(value: string) {
  return escapeHtml(value).replace(/\r?\n/g, "<br />");
}
