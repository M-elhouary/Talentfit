import type { RequestHandler } from "express";
import { getSessionUser } from "./auth.service.js";
import { getSessionToken } from "./session-cookie.js";

export const getSessionController: RequestHandler = async (req, res, next) => {
  try {
    const user = await getSessionUser(getSessionToken(req.get("cookie")));
    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};
