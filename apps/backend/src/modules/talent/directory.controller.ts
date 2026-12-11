import type { RequestHandler } from "express";
import { parseTalentDirectoryQuery } from "./directory.schemas.js";
import { searchTalentDirectory } from "./directory.service.js";

export const searchTalentDirectoryController: RequestHandler = async (req, res, next) => {
  if (!req.user) {
    next(new Error("Talent directory requires an authenticated user."));
    return;
  }

  const parsedQuery = parseTalentDirectoryQuery(req.query);
  if (!parsedQuery.success) {
    res.status(422).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Query parameters are invalid.",
        requestId: res.locals.requestId,
        details: parsedQuery.details,
      },
    });
    return;
  }

  try {
    res.json(await searchTalentDirectory(req.user.id, parsedQuery.data));
  } catch (error) {
    next(error);
  }
};
