import type { RequestHandler } from "express";
import { parseForgotPasswordBody, parseLoginBody, parseResetPasswordBody, parseTalentRegistrationBody, parseVerifyEmailBody } from "./auth.schemas.js";
import { deactivateAccount, deleteAccount, EmailAlreadyRegisteredError, EmailNotVerifiedError, getSessionUser, InvalidCredentialsError, InvalidEmailVerificationTokenError, InvalidPasswordResetTokenError, registerTalent, requestPasswordReset, resetPassword, signIn, signOut, verifyEmail } from "./auth.service.js";
import { EmailDeliveryConfigurationError } from "../email/email-config.js";
import { clearSessionCookie, getSessionToken, setSessionCookie } from "./session-cookie.js";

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
