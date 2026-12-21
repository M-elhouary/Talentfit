import type { RequestHandler } from "express";
import { parseForgotPasswordBody, parseLoginBody, parseRequestEmailChangeBody, parseResetPasswordBody, parseTalentRegistrationBody, parseVerifyEmailBody } from "./auth.schemas.js";
import { confirmEmailChange, deactivateAccount, deleteAccount, EmailAlreadyRegisteredError, EmailChangeUnchangedError, EmailNotVerifiedError, getSessionUser, InvalidCredentialsError, InvalidCurrentPasswordError, InvalidEmailChangeTokenError, InvalidEmailVerificationTokenError, InvalidPasswordResetTokenError, registerTalent, requestEmailChange, requestPasswordReset, resetPassword, signIn, signOut, verifyEmail } from "./auth.service.js";
import { EmailDeliveryConfigurationError } from "../email/email-config.js";
import {
  clearGoogleOAuthStateCookie,
  clearSessionCookie,
  getGoogleOAuthStateCookie,
  getSessionToken,
  setGoogleOAuthStateCookie,
  setSessionCookie,
} from "./session-cookie.js";
import {
  GoogleAccountLinkRequiredError,
  GoogleOAuthAccountUnavailableError,
  InvalidGoogleOAuthCallbackError,
  signInWithGoogle,
  getGoogleAuthorizationUrl,
} from "./google-oauth.service.js";
import {
  getGoogleOAuthConfig,
  getGoogleOAuthRedirectUrl,
  GoogleOAuthConfigurationError,
} from "./google-oauth-config.js";
import {
  respondError,
  respondUnauthenticated,
} from "../../shared/http.js";

export const googleOAuthStartController: RequestHandler = async (_req, res, next) => {
  try {
    const authorization = await getGoogleAuthorizationUrl();
    setGoogleOAuthStateCookie(res, authorization.state);
    res.redirect(302, authorization.url);
  } catch (error) {
    if (error instanceof GoogleOAuthConfigurationError) {
      respondError(res, 503, "SERVICE_UNAVAILABLE", "Google sign-in is not configured.");
      return;
    }
    next(error);
  }
};

export const googleOAuthCallbackController: RequestHandler = async (req, res, next) => {
  const browserState = getGoogleOAuthStateCookie(req.get("cookie"));
  clearGoogleOAuthStateCookie(res);
  try {
    const config = getGoogleOAuthConfig();
    const providerError = typeof req.query.error === "string" ? req.query.error : undefined;
    if (providerError) {
      const error = providerError === "access_denied" ? "cancelled" : "failed";
      res.redirect(302, getGoogleOAuthRedirectUrl(config.appPublicUrl, error));
      return;
    }

    const code = typeof req.query.code === "string" ? req.query.code : "";
    const state = typeof req.query.state === "string" ? req.query.state : "";
    const { sessionToken } = await signInWithGoogle(code, state, browserState);
    setSessionCookie(res, sessionToken);
    res.redirect(302, getGoogleOAuthRedirectUrl(config.appPublicUrl));
  } catch (error) {
    if (
      error instanceof GoogleAccountLinkRequiredError
      || error instanceof GoogleOAuthAccountUnavailableError
      || error instanceof InvalidGoogleOAuthCallbackError
    ) {
      try {
        const config = getGoogleOAuthConfig();
        const destination = error instanceof GoogleAccountLinkRequiredError
          ? "account_exists"
          : "failed";
        res.redirect(302, getGoogleOAuthRedirectUrl(config.appPublicUrl, destination));
      } catch (configurationError) {
        if (configurationError instanceof GoogleOAuthConfigurationError) {
          respondError(res, 503, "SERVICE_UNAVAILABLE", "Google sign-in is not configured.");
          return;
        }
        next(configurationError);
      }
      return;
    }
    if (error instanceof GoogleOAuthConfigurationError) {
      respondError(res, 503, "SERVICE_UNAVAILABLE", "Google sign-in is not configured.");
      return;
    }
    next(error);
  }
};

export const registerTalentController: RequestHandler = async (req, res, next) => {
  const parsedBody = parseTalentRegistrationBody(req.body);
  if (!parsedBody.success) {
    respondError(res, 422, "VALIDATION_ERROR", "Request body is invalid.", parsedBody.details);
    return;
  }

  try {
    const { user } = await registerTalent(parsedBody.data);
    res.status(201).json({ user, emailVerificationRequired: true });
  } catch (error) {
    if (error instanceof EmailAlreadyRegisteredError) {
      respondError(res, 409, "CONFLICT", error.message);
      return;
    }
    if (error instanceof EmailDeliveryConfigurationError) {
      respondError(res, 503, "SERVICE_UNAVAILABLE", "Email verification delivery is unavailable.");
      return;
    }
    next(error);
  }
};

export const forgotPasswordController: RequestHandler = async (req, res, next) => {
  const parsedBody = parseForgotPasswordBody(req.body);
  if (!parsedBody.success) {
    respondError(res, 422, "VALIDATION_ERROR", "Request body is invalid.", parsedBody.details);
    return;
  }

  try {
    await requestPasswordReset(parsedBody.data);
    res.status(200).json({
      message: "If an account exists for this email, password reset instructions will be sent.",
      requestId: res.locals.requestId,
    });
  } catch (error) {
    if (error instanceof EmailDeliveryConfigurationError) {
      respondError(res, 503, "SERVICE_UNAVAILABLE", "Password reset email delivery is unavailable.");
      return;
    }
    next(error);
  }
};

export const resetPasswordController: RequestHandler = async (req, res, next) => {
  const parsedBody = parseResetPasswordBody(req.body);
  if (!parsedBody.success) {
    respondError(res, 422, "VALIDATION_ERROR", "Request body is invalid.", parsedBody.details);
    return;
  }

  try {
    await resetPassword(parsedBody.data);
    res.status(200).json({
      message: "Password has been reset.",
      requestId: res.locals.requestId,
    });
  } catch (error) {
    if (error instanceof InvalidPasswordResetTokenError) {
      respondError(res, 400, "BAD_REQUEST", error.message);
      return;
    }
    next(error);
  }
};

export const loginController: RequestHandler = async (req, res, next) => {
  const parsedBody = parseLoginBody(req.body);
  if (!parsedBody.success) {
    respondError(res, 422, "VALIDATION_ERROR", "Request body is invalid.", parsedBody.details);
    return;
  }

  try {
    const { user, sessionToken } = await signIn(parsedBody.data);
    setSessionCookie(res, sessionToken);
    res.status(200).json({ user });
  } catch (error) {
    if (error instanceof InvalidCredentialsError) {
      respondError(res, 401, "UNAUTHENTICATED", error.message);
      return;
    }
    if (error instanceof EmailNotVerifiedError) {
      respondError(res, 403, "EMAIL_NOT_VERIFIED", error.message);
      return;
    }
    next(error);
  }
};

export const verifyEmailController: RequestHandler = async (req, res, next) => {
  const parsedBody = parseVerifyEmailBody(req.body);
  if (!parsedBody.success) {
    respondError(res, 422, "VALIDATION_ERROR", "Request body is invalid.", parsedBody.details);
    return;
  }

  try {
    await verifyEmail(parsedBody.data);
    res.status(200).json({ message: "Email address verified." });
  } catch (error) {
    if (error instanceof InvalidEmailVerificationTokenError) {
      respondError(res, 400, "BAD_REQUEST", error.message);
      return;
    }
    next(error);
  }
};

export const requestEmailChangeController: RequestHandler = async (req, res, next) => {
  const parsedBody = parseRequestEmailChangeBody(req.body);
  if (!parsedBody.success) {
    respondError(res, 422, "VALIDATION_ERROR", "Request body is invalid.", parsedBody.details);
    return;
  }
  if (!req.user) {
    respondUnauthenticated(res);
    return;
  }

  try {
    await requestEmailChange(req.user.id, parsedBody.data);
    res.status(202).json({
      message: "A confirmation link has been sent to the new email address.",
      requestId: res.locals.requestId,
    });
  } catch (error) {
    if (error instanceof InvalidCurrentPasswordError) {
      respondError(res, 401, "INVALID_CREDENTIALS", error.message);
      return;
    }
    if (error instanceof EmailAlreadyRegisteredError || error instanceof EmailChangeUnchangedError) {
      respondError(res, 409, "CONFLICT", error.message);
      return;
    }
    if (error instanceof EmailDeliveryConfigurationError) {
      respondError(res, 503, "SERVICE_UNAVAILABLE", "Email change confirmation is unavailable.");
      return;
    }
    next(error);
  }
};

export const confirmEmailChangeController: RequestHandler = async (req, res, next) => {
  const parsedBody = parseVerifyEmailBody(req.body);
  if (!parsedBody.success) {
    respondError(res, 422, "VALIDATION_ERROR", "Request body is invalid.", parsedBody.details);
    return;
  }

  try {
    await confirmEmailChange(parsedBody.data.token);
    res.status(200).json({
      message: "Email address changed.",
      requestId: res.locals.requestId,
    });
  } catch (error) {
    if (error instanceof InvalidEmailChangeTokenError) {
      respondError(res, 400, "BAD_REQUEST", error.message);
      return;
    }
    if (error instanceof EmailAlreadyRegisteredError) {
      respondError(res, 409, "CONFLICT", error.message);
      return;
    }
    next(error);
  }
};

export const logoutController: RequestHandler = async (req, res, next) => {
  try {
    await signOut(getSessionToken(req.get("cookie")));
    clearSessionCookie(res);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

export const deleteAccountController: RequestHandler = async (req, res, next) => {
  if (!req.user) {
    respondUnauthenticated(res);
    return;
  }

  try {
    await deleteAccount(req.user.id);
    clearSessionCookie(res);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

export const deactivateAccountController: RequestHandler = async (req, res, next) => {
  if (!req.user) {
    respondUnauthenticated(res);
    return;
  }

  try {
    await deactivateAccount(req.user.id);
    clearSessionCookie(res);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

export const getSessionController: RequestHandler = async (req, res, next) => {
  try {
    const user = await getSessionUser(getSessionToken(req.get("cookie")));
    if (!user) {
      respondUnauthenticated(res);
      return;
    }

    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};
