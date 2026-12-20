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

export const googleOAuthStartController: RequestHandler = async (_req, res, next) => {
  try {
    const authorization = await getGoogleAuthorizationUrl();
    setGoogleOAuthStateCookie(res, authorization.state);
    res.redirect(302, authorization.url);
  } catch (error) {
    if (error instanceof GoogleOAuthConfigurationError) {
      res.status(503).json({
        error: {
          code: "SERVICE_UNAVAILABLE",
          message: "Google sign-in is not configured.",
          requestId: res.locals.requestId,
        },
      });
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
          res.status(503).json({
            error: {
              code: "SERVICE_UNAVAILABLE",
              message: "Google sign-in is not configured.",
              requestId: res.locals.requestId,
            },
          });
          return;
        }
        next(configurationError);
      }
      return;
    }
    if (error instanceof GoogleOAuthConfigurationError) {
      res.status(503).json({
        error: {
          code: "SERVICE_UNAVAILABLE",
          message: "Google sign-in is not configured.",
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    next(error);
  }
};

export const registerTalentController: RequestHandler = async (req, res, next) => {
  const parsedBody = parseTalentRegistrationBody(req.body);
  if (!parsedBody.success) {
    res.status(422).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request body is invalid.",
        requestId: res.locals.requestId,
        details: parsedBody.details,
      },
    });
    return;
  }

  try {
    const { user } = await registerTalent(parsedBody.data);
    res.status(201).json({ user, emailVerificationRequired: true });
  } catch (error) {
    if (error instanceof EmailAlreadyRegisteredError) {
      res.status(409).json({
        error: {
          code: "CONFLICT",
          message: error.message,
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    if (error instanceof EmailDeliveryConfigurationError) {
      res.status(503).json({
        error: {
          code: "SERVICE_UNAVAILABLE",
          message: "Email verification delivery is unavailable.",
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    next(error);
  }
};

export const forgotPasswordController: RequestHandler = async (req, res, next) => {
  const parsedBody = parseForgotPasswordBody(req.body);
  if (!parsedBody.success) {
    res.status(422).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request body is invalid.",
        requestId: res.locals.requestId,
        details: parsedBody.details,
      },
    });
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
      res.status(503).json({
        error: {
          code: "SERVICE_UNAVAILABLE",
          message: "Password reset email delivery is unavailable.",
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    next(error);
  }
};

export const resetPasswordController: RequestHandler = async (req, res, next) => {
  const parsedBody = parseResetPasswordBody(req.body);
  if (!parsedBody.success) {
    res.status(422).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request body is invalid.",
        requestId: res.locals.requestId,
        details: parsedBody.details,
      },
    });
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
      res.status(400).json({
        error: {
          code: "BAD_REQUEST",
          message: error.message,
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    next(error);
  }
};

export const loginController: RequestHandler = async (req, res, next) => {
  const parsedBody = parseLoginBody(req.body);
  if (!parsedBody.success) {
    res.status(422).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request body is invalid.",
        requestId: res.locals.requestId,
        details: parsedBody.details,
      },
    });
    return;
  }

  try {
    const { user, sessionToken } = await signIn(parsedBody.data);
    setSessionCookie(res, sessionToken);
    res.status(200).json({ user });
  } catch (error) {
    if (error instanceof InvalidCredentialsError) {
      res.status(401).json({
        error: {
          code: "UNAUTHENTICATED",
          message: error.message,
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    if (error instanceof EmailNotVerifiedError) {
      res.status(403).json({
        error: {
          code: "EMAIL_NOT_VERIFIED",
          message: error.message,
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    next(error);
  }
};

export const verifyEmailController: RequestHandler = async (req, res, next) => {
  const parsedBody = parseVerifyEmailBody(req.body);
  if (!parsedBody.success) {
    res.status(422).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request body is invalid.",
        requestId: res.locals.requestId,
        details: parsedBody.details,
      },
    });
    return;
  }

  try {
    await verifyEmail(parsedBody.data);
    res.status(200).json({ message: "Email address verified." });
  } catch (error) {
    if (error instanceof InvalidEmailVerificationTokenError) {
      res.status(400).json({
        error: {
          code: "BAD_REQUEST",
          message: error.message,
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    next(error);
  }
};

export const requestEmailChangeController: RequestHandler = async (req, res, next) => {
  const parsedBody = parseRequestEmailChangeBody(req.body);
  if (!parsedBody.success) {
    res.status(422).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request body is invalid.",
        requestId: res.locals.requestId,
        details: parsedBody.details,
      },
    });
    return;
  }
  if (!req.user) {
    res.status(401).json({
      error: {
        code: "UNAUTHENTICATED",
        message: "A valid session is required.",
        requestId: res.locals.requestId,
      },
    });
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
      res.status(401).json({
        error: {
          code: "INVALID_CREDENTIALS",
          message: error.message,
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    if (error instanceof EmailAlreadyRegisteredError || error instanceof EmailChangeUnchangedError) {
      res.status(409).json({
        error: {
          code: "CONFLICT",
          message: error.message,
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    if (error instanceof EmailDeliveryConfigurationError) {
      res.status(503).json({
        error: {
          code: "SERVICE_UNAVAILABLE",
          message: "Email change confirmation is unavailable.",
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    next(error);
  }
};

export const confirmEmailChangeController: RequestHandler = async (req, res, next) => {
  const parsedBody = parseVerifyEmailBody(req.body);
  if (!parsedBody.success) {
    res.status(422).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request body is invalid.",
        requestId: res.locals.requestId,
        details: parsedBody.details,
      },
    });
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
      res.status(400).json({
        error: {
          code: "BAD_REQUEST",
          message: error.message,
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    if (error instanceof EmailAlreadyRegisteredError) {
      res.status(409).json({
        error: {
          code: "CONFLICT",
          message: error.message,
          requestId: res.locals.requestId,
        },
      });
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
  try {
    const authenticatedUser = (req as typeof req & { user?: { id: string } }).user;
    if (!authenticatedUser) {
      res.status(401).json({
        error: {
          code: "UNAUTHENTICATED",
          message: "A valid session is required.",
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    await deleteAccount(authenticatedUser.id);
    clearSessionCookie(res);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

export const deactivateAccountController: RequestHandler = async (req, res, next) => {
  try {
    const authenticatedUser = (req as typeof req & { user?: { id: string } }).user;
    if (!authenticatedUser) {
      res.status(401).json({
        error: {
          code: "UNAUTHENTICATED",
          message: "A valid session is required.",
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    await deactivateAccount(authenticatedUser.id);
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
      res.status(401).json({
        error: {
          code: "UNAUTHENTICATED",
          message: "A valid session is required.",
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};
