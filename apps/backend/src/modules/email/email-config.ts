export type EmailDeliveryConfig = {
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser?: string;
  smtpPassword?: string;
  from: string;
  appPublicUrl: string;
  outboxEncryptionKey: Buffer;
};

export class EmailDeliveryConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EmailDeliveryConfigurationError";
  }
}

function configurationError(message: string): never {
  throw new EmailDeliveryConfigurationError(message);
}

function readBoolean(value: string | undefined, name: string): boolean {
  if (value === undefined || value === "") {
    return false;
  }
  if (value === "true") {
    return true;
  }
  if (value === "false") {
    return false;
  }

  return configurationError(`${name} must be "true" or "false".`);
}

export function getEmailDeliveryConfig(required = false): EmailDeliveryConfig | null {
  const smtpHost = process.env.SMTP_HOST?.trim();
  const optionalValues = [
    process.env.SMTP_USER,
    process.env.SMTP_PASS,
    process.env.EMAIL_FROM,
    process.env.APP_PUBLIC_URL,
    process.env.EMAIL_OUTBOX_ENCRYPTION_KEY,
  ];

  if (!smtpHost) {
    if (required || optionalValues.some(value => value?.trim())) {
      return configurationError("SMTP_HOST is required to send verification emails.");
    }
    return null;
  }

  const smtpPort = Number(process.env.SMTP_PORT ?? "587");
  if (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535) {
    return configurationError("SMTP_PORT must be an integer between 1 and 65535.");
  }

  const smtpUser = process.env.SMTP_USER?.trim() || undefined;
  const smtpPassword = process.env.SMTP_PASS || undefined;
  if (Boolean(smtpUser) !== Boolean(smtpPassword)) {
    return configurationError("SMTP_USER and SMTP_PASS must either both be set or both be empty.");
  }

  const from = process.env.EMAIL_FROM?.trim();
  if (!from) {
    return configurationError("EMAIL_FROM is required to send verification emails.");
  }

  const appPublicUrl = process.env.APP_PUBLIC_URL?.trim();
  if (!appPublicUrl) {
    return configurationError("APP_PUBLIC_URL is required to build verification links.");
  }
  let parsedAppUrl: URL;
  try {
    parsedAppUrl = new URL(appPublicUrl);
  } catch {
    return configurationError("APP_PUBLIC_URL must be an absolute HTTP or HTTPS URL.");
  }
  if (!["http:", "https:"].includes(parsedAppUrl.protocol) || parsedAppUrl.username || parsedAppUrl.password) {
    return configurationError("APP_PUBLIC_URL must be an absolute HTTP or HTTPS URL without credentials.");
  }
  if (process.env.NODE_ENV === "production" && parsedAppUrl.protocol !== "https:") {
    return configurationError("APP_PUBLIC_URL must use HTTPS in production.");
  }

  const encryptionKeyHex = process.env.EMAIL_OUTBOX_ENCRYPTION_KEY?.trim() ?? "";
  if (!/^[0-9a-f]{64}$/i.test(encryptionKeyHex)) {
    return configurationError("EMAIL_OUTBOX_ENCRYPTION_KEY must be a 32-byte hexadecimal key.");
  }

  return {
    smtpHost,
    smtpPort,
    smtpSecure: readBoolean(process.env.SMTP_SECURE, "SMTP_SECURE"),
    smtpUser,
    smtpPassword,
    from,
    appPublicUrl: parsedAppUrl.toString(),
    outboxEncryptionKey: Buffer.from(encryptionKeyHex, "hex"),
  };
}
