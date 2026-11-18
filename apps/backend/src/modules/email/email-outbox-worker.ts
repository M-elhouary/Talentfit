import { createTransport } from "nodemailer";
import { prisma } from "../../database/client.js";
import { getEmailDeliveryConfig } from "./email-config.js";
import { decryptEmailPayload } from "./email-outbox-crypto.js";

const pollIntervalMs = 5_000;
const batchSize = 10;
const retryBaseDelayMs = 60_000;
const retryMaxDelayMs = 6 * 60 * 60 * 1000;

type ClaimedEmail = {
  id: string;
  recipient: string;
  encryptedPayload: string | null;
  expiresAt: Date;
  attempts: number;
};

async function expirePendingEmails(): Promise<void> {
  await prisma.emailOutbox.updateMany({
    where: {
      status: { in: ["PENDING", "PROCESSING"] },
      expiresAt: { lte: new Date() },
    },
    data: {
      status: "FAILED",
      encryptedPayload: null,
      lockedAt: null,
    },
  });
}

async function claimPendingEmails(): Promise<ClaimedEmail[]> {
  return prisma.$queryRaw<ClaimedEmail[]>`
    WITH available_emails AS (
      SELECT "id"
      FROM "email_outbox"
      WHERE (
        "status" = 'PENDING'::"EmailOutboxStatus"
        AND "available_at" <= NOW()
        AND "expires_at" > NOW()
      ) OR (
        "status" = 'PROCESSING'::"EmailOutboxStatus"
        AND "locked_at" <= NOW() - INTERVAL '5 minutes'
        AND "expires_at" > NOW()
      )
      ORDER BY "created_at"
      FOR UPDATE SKIP LOCKED
      LIMIT ${batchSize}
    )
    UPDATE "email_outbox" AS outbox
    SET
      "status" = 'PROCESSING',
      "locked_at" = NOW(),
      "attempts" = outbox."attempts" + 1
    FROM available_emails
    WHERE outbox."id" = available_emails."id"
    RETURNING
      outbox."id",
      outbox."recipient",
      outbox."encrypted_payload" AS "encryptedPayload",
      outbox."expires_at" AS "expiresAt",
      outbox."attempts"
  `;
}

function getVerificationUrl(encryptedPayload: string, encryptionKey: Buffer): string {
  const payload: unknown = JSON.parse(decryptEmailPayload(encryptedPayload, encryptionKey));
  if (
    typeof payload !== "object"
    || payload === null
    || !("verificationUrl" in payload)
    || typeof payload.verificationUrl !== "string"
  ) {
    throw new Error("Email outbox payload is invalid.");
  }

  const verificationUrl = new URL(payload.verificationUrl);
  if (!["http:", "https:"].includes(verificationUrl.protocol)) {
    throw new Error("Email verification URL must use HTTP or HTTPS.");
  }
  return verificationUrl.toString();
}

function getVerificationEmailContent(verificationUrl: string): { text: string; html: string } {
  const escapedUrl = verificationUrl.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
  return {
    text: [
      "Verify your Talentfit email address",
      "",
      "Open this link to verify your email address:",
      verificationUrl,
      "",
      "This link expires in 24 hours. If you did not create this account, you can ignore this email.",
    ].join("\n"),
    html: [
      "<p>Verify your Talentfit email address.</p>",
      `<p><a href="${escapedUrl}">Verify your email address</a></p>`,
      "<p>This link expires in 24 hours. If you did not create this account, you can ignore this email.</p>",
    ].join(""),
  };
}

function getRetryDelayMs(attempts: number): number {
  return Math.min(retryBaseDelayMs * 2 ** Math.min(attempts - 1, 9), retryMaxDelayMs);
}

async function deliverEmail(
  email: ClaimedEmail,
  transporter: ReturnType<typeof createTransport>,
  from: string,
  encryptionKey: Buffer,
): Promise<void> {
  if (email.expiresAt <= new Date()) {
    await prisma.emailOutbox.updateMany({
      where: { id: email.id, status: "PROCESSING", attempts: email.attempts },
      data: {
        status: "FAILED",
        lockedAt: null,
        encryptedPayload: null,
      },
    });
    return;
  }

  if (!email.encryptedPayload) {
    throw new Error("Email outbox payload is missing.");
  }

  const verificationUrl = getVerificationUrl(email.encryptedPayload, encryptionKey);
  const content = getVerificationEmailContent(verificationUrl);
  await transporter.sendMail({
    from,
    to: email.recipient,
    subject: "Verify your Talentfit email address",
    ...content,
  });

  await prisma.emailOutbox.updateMany({
    where: { id: email.id, status: "PROCESSING", attempts: email.attempts },
    data: {
      status: "SENT",
      sentAt: new Date(),
      lockedAt: null,
      encryptedPayload: null,
    },
  });
}

async function scheduleRetry(email: ClaimedEmail): Promise<void> {
  await prisma.emailOutbox.updateMany({
    where: { id: email.id, status: "PROCESSING", attempts: email.attempts },
    data: {
      status: "PENDING",
      availableAt: new Date(Date.now() + getRetryDelayMs(email.attempts)),
      lockedAt: null,
    },
  });
}

async function processPendingEmails(
  transporter: ReturnType<typeof createTransport>,
  from: string,
  encryptionKey: Buffer,
): Promise<void> {
  await expirePendingEmails();
  const emails = await claimPendingEmails();
  for (const email of emails) {
    try {
      await deliverEmail(email, transporter, from, encryptionKey);
    } catch (error) {
      try {
        await scheduleRetry(email);
      } catch (retryError) {
        console.error("Failed to reschedule an email outbox message.", {
          id: email.id,
          attempts: email.attempts,
          error: retryError instanceof Error ? retryError.message : String(retryError),
        });
      }

      console.error("Email delivery failed; the outbox message will be retried.", {
        id: email.id,
        attempts: email.attempts,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
}

export function startEmailOutboxWorker(): () => Promise<void> {
  let config: ReturnType<typeof getEmailDeliveryConfig>;
  try {
    config = getEmailDeliveryConfig();
  } catch (error) {
    console.error("Email outbox worker configuration is invalid.", error);
    return async () => {};
  }

  if (!config) {
    console.warn("SMTP is not configured; the email outbox worker is disabled.");
    return async () => {};
  }

  const transporter = createTransport({
    host: config.smtpHost,
    port: config.smtpPort,
    secure: config.smtpSecure,
    auth: config.smtpUser && config.smtpPassword
      ? { user: config.smtpUser, pass: config.smtpPassword }
      : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 30_000,
  });

  let stopping = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let activeRun: Promise<void> | undefined;

  const poll = (): void => {
    if (stopping) {
      return;
    }

    activeRun = processPendingEmails(transporter, config.from, config.outboxEncryptionKey)
      .catch((error: unknown) => {
        console.error("Email outbox polling failed.", error);
      })
      .finally(() => {
        activeRun = undefined;
        if (!stopping) {
          timer = setTimeout(poll, pollIntervalMs);
          timer.unref();
        }
      });
  };

  poll();

  return async () => {
    stopping = true;
    if (timer) {
      clearTimeout(timer);
    }
    await activeRun;
    transporter.close();
  };
}
