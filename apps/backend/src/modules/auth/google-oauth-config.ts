export type GoogleOAuthConfig = {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  appPublicUrl: URL;
};

export class GoogleOAuthConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GoogleOAuthConfigurationError";
  }
}

function readUrl(value: string | undefined, name: string): URL {
  if (!value?.trim()) {
    throw new GoogleOAuthConfigurationError(`${name} is required.`);
  }

  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new GoogleOAuthConfigurationError(`${name} must be an absolute HTTP or HTTPS URL.`);
  }

  if (
    !["http:", "https:"].includes(url.protocol)
    || url.username
    || url.password
    || (process.env.NODE_ENV === "production" && url.protocol !== "https:")
  ) {
    throw new GoogleOAuthConfigurationError(`${name} must be a safe HTTP or HTTPS URL.`);
  }

  return url;
}

export function getGoogleOAuthConfig(
  env: NodeJS.ProcessEnv = process.env,
): GoogleOAuthConfig {
  const clientId = env.GOOGLE_OAUTH_CLIENT_ID?.trim();
  const clientSecret = env.GOOGLE_OAUTH_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new GoogleOAuthConfigurationError(
      "GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET are required.",
    );
  }

  return {
    clientId,
    clientSecret,
    redirectUri: readUrl(env.GOOGLE_OAUTH_REDIRECT_URI, "GOOGLE_OAUTH_REDIRECT_URI").toString(),
    appPublicUrl: readUrl(env.APP_PUBLIC_URL, "APP_PUBLIC_URL"),
  };
}

export function getGoogleOAuthRedirectUrl(
  appPublicUrl: URL,
  error?: "cancelled" | "account_exists" | "failed",
): string {
  const destination = new URL(error ? "/sign-in" : "/", appPublicUrl);
  if (error) {
    destination.searchParams.set("googleOAuthError", error);
  }
  return destination.toString();
}
