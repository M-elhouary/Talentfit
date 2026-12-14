import { decryptEmailPayload } from "./email-outbox-crypto.js";

export type EmailMessageContent = {
  subject: string;
  text: string;
  html: string;
};

function getSafeHttpUrl(value: string): string {
  const url = new URL(value);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
    throw new Error("Email URL must use HTTP or HTTPS and must not contain credentials.");
  }
  return url.toString();
}

function formatEmailContent(
  title: string,
  instruction: string,
  url: string,
  closing: string,
): EmailMessageContent {
  const escapedUrl = url.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
  return {
    subject: title,
    text: [title, "", instruction, url, "", closing].join("\n"),
    html: [
      `<p>${title}.</p>`,
      `<p><a href="${escapedUrl}">${instruction}</a></p>`,
      `<p>${closing}</p>`,
    ].join(""),
  };
}

export function getEmailMessageContent(
  encryptedPayload: string,
  encryptionKey: Buffer,
): EmailMessageContent {
  const payload: unknown = JSON.parse(decryptEmailPayload(encryptedPayload, encryptionKey));
  if (typeof payload !== "object" || payload === null) {
    throw new Error("Email outbox payload is invalid.");
  }

  if ("type" in payload && payload.type === "PASSWORD_RESET") {
    if (!("resetUrl" in payload) || typeof payload.resetUrl !== "string") {
      throw new Error("Password reset email payload is invalid.");
    }

    return formatEmailContent(
      "Reset your Talentfit password",
      "Use this link to reset your password:",
      getSafeHttpUrl(payload.resetUrl),
      "This link expires in 30 minutes. If you did not request a password reset, you can ignore this email.",
    );
  }

  if ("type" in payload && payload.type === "EMAIL_CHANGE") {
    if (!("verificationUrl" in payload) || typeof payload.verificationUrl !== "string") {
      throw new Error("Email change payload is invalid.");
    }

    return formatEmailContent(
      "Confirm your Talentfit email change",
      "Use this link to confirm your new email address:",
      getSafeHttpUrl(payload.verificationUrl),
      "This link expires in 24 hours. If you did not request this change, you can ignore this email.",
    );
  }

  if (
    ("type" in payload && payload.type !== "EMAIL_VERIFICATION")
    || !("verificationUrl" in payload)
    || typeof payload.verificationUrl !== "string"
  ) {
    throw new Error("Email outbox payload is invalid.");
  }

  return formatEmailContent(
    "Verify your Talentfit email address",
    "Open this link to verify your email address:",
    getSafeHttpUrl(payload.verificationUrl),
    "This link expires in 24 hours. If you did not create this account, you can ignore this email.",
  );
}
