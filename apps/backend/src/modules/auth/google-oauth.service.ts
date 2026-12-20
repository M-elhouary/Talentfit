import { createHash, randomBytes } from "node:crypto";
import { CodeChallengeMethod, OAuth2Client } from "google-auth-library";
import {
  consumeGoogleOAuthState,
  storeGoogleOAuthState,
} from "../../middleware/auth-rate-limit.js";
import {
  createGoogleUser,
  createLoginSession,
  findUserByEmail,
  findUserByGoogleSubject,
} from "./auth.repository.js";
import { getGoogleOAuthConfig } from "./google-oauth-config.js";

const sessionLifetimeMs = 7 * 24 * 60 * 60 * 1000;

type GoogleOAuthTransaction = {
  nonce: string;
  codeVerifier: string;
};

type GoogleUser = {
  id: string;
  email: string;
  role: "TALENT" | "ADMIN";
};

export class InvalidGoogleOAuthCallbackError extends Error {
  constructor(options?: ErrorOptions) {
    super("Google sign-in could not be verified.", options);
    this.name = "InvalidGoogleOAuthCallbackError";
  }
}

export class GoogleAccountLinkRequiredError extends Error {
  constructor() {
    super("Sign in to your existing account before connecting Google.");
    this.name = "GoogleAccountLinkRequiredError";
  }
}

export class GoogleOAuthAccountUnavailableError extends Error {
  constructor() {
    super("This account is currently unavailable.");
    this.name = "GoogleOAuthAccountUnavailableError";
  }
}

function randomUrlSafeValue(): string {
  return randomBytes(32).toString("base64url");
}

function isUniqueConstraintError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

function getGoogleResponseStatus(error: unknown): number | undefined {
  if (
    typeof error !== "object"
    || error === null
    || !("response" in error)
    || typeof error.response !== "object"
    || error.response === null
    || !("status" in error.response)
    || typeof error.response.status !== "number"
  ) {
    return undefined;
  }
  return error.response.status;
}

function isGoogleRequestError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "config" in error;
}

export async function getGoogleAuthorizationUrl(): Promise<{ url: string; state: string }> {
  const config = getGoogleOAuthConfig();
  const state = randomUrlSafeValue();
  const nonce = randomUrlSafeValue();
  const codeVerifier = randomUrlSafeValue();
  const codeChallenge = createHash("sha256").update(codeVerifier).digest("base64url");
  const transaction: GoogleOAuthTransaction = { nonce, codeVerifier };

  await storeGoogleOAuthState(state, JSON.stringify(transaction));

  const client = new OAuth2Client(config.clientId, config.clientSecret, config.redirectUri);
  return {
    url: client.generateAuthUrl({
      access_type: "online",
      scope: ["openid", "email", "profile"],
      state,
      nonce,
      code_challenge: codeChallenge,
      code_challenge_method: CodeChallengeMethod.S256,
    }),
    state,
  };
}

export async function findOrCreateGoogleUser(input: {
  googleSubject: string;
  email: string;
  firstName?: string;
  lastName?: string;
}): Promise<GoogleUser> {
  const existingGoogleUser = await findUserByGoogleSubject(input.googleSubject);
  if (existingGoogleUser) {
    return existingGoogleUser;
  }

  if (await findUserByEmail(input.email)) {
    const linkedUser = await findUserByGoogleSubject(input.googleSubject);
    if (linkedUser) {
      return linkedUser;
    }
    throw new GoogleAccountLinkRequiredError();
  }

  try {
    return await createGoogleUser(input);
  } catch (error) {
    if (!isUniqueConstraintError(error)) {
      throw error;
    }

    const linkedUser = await findUserByGoogleSubject(input.googleSubject);
    if (linkedUser) {
      return linkedUser;
    }
    if (await findUserByEmail(input.email)) {
      throw new GoogleAccountLinkRequiredError();
    }
    throw error;
  }
}

export async function signInWithGoogle(code: string, state: string, browserState: string | undefined): Promise<{
  user: GoogleUser;
  sessionToken: string;
}> {
  if (
    code.length === 0
    || code.length > 4096
    || /[\u0000-\u0020]/.test(code)
    || !/^[A-Za-z0-9_-]{43}$/.test(state)
    || state !== browserState
  ) {
    throw new InvalidGoogleOAuthCallbackError();
  }

  const serializedTransaction = await consumeGoogleOAuthState(state);
  if (!serializedTransaction) {
    throw new InvalidGoogleOAuthCallbackError();
  }

  let transaction: GoogleOAuthTransaction;
  try {
    const parsed: unknown = JSON.parse(serializedTransaction);
    if (
      typeof parsed !== "object"
      || parsed === null
      || !("nonce" in parsed)
      || typeof parsed.nonce !== "string"
      || !("codeVerifier" in parsed)
      || typeof parsed.codeVerifier !== "string"
    ) {
      throw new Error("Invalid OAuth transaction.");
    }
    transaction = { nonce: parsed.nonce, codeVerifier: parsed.codeVerifier };
  } catch {
    throw new InvalidGoogleOAuthCallbackError();
  }

  const config = getGoogleOAuthConfig();
  const client = new OAuth2Client(config.clientId, config.clientSecret, config.redirectUri);
  let tokens;
  try {
    ({ tokens } = await client.getToken({ code, codeVerifier: transaction.codeVerifier }));
  } catch (error) {
    const responseStatus = getGoogleResponseStatus(error);
    if (responseStatus === 400 || responseStatus === 401) {
      throw new InvalidGoogleOAuthCallbackError({ cause: error });
    }
    throw error;
  }

  if (!tokens.id_token) {
    throw new InvalidGoogleOAuthCallbackError();
  }

  let payload;
  try {
    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: config.clientId,
    });
    payload = ticket.getPayload();
  } catch (error) {
    if (isGoogleRequestError(error)) {
      throw error;
    }
    throw new InvalidGoogleOAuthCallbackError({ cause: error });
  }

  if (
    !payload
    || !payload.sub
    || payload.nonce !== transaction.nonce
    || payload.email_verified !== true
    || typeof payload.email !== "string"
  ) {
    throw new InvalidGoogleOAuthCallbackError();
  }

  const email = payload.email.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new InvalidGoogleOAuthCallbackError();
  }

  const firstName = typeof payload.given_name === "string" ? payload.given_name.trim() : "";
  const lastName = typeof payload.family_name === "string" ? payload.family_name.trim() : "";
  const profileName = firstName.length > 0 && firstName.length <= 100
    && lastName.length > 0 && lastName.length <= 100;
  const user = await findOrCreateGoogleUser({
    googleSubject: payload.sub,
    email,
    ...(profileName ? { firstName, lastName } : {}),
  });

  const sessionToken = randomUrlSafeValue();
  const sessionCreated = await createLoginSession(
    user.id,
    createHash("sha256").update(sessionToken).digest("hex"),
    new Date(Date.now() + sessionLifetimeMs),
  );
  if (!sessionCreated) {
    throw new GoogleOAuthAccountUnavailableError();
  }

  return { user, sessionToken };
}
