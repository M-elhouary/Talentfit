import type { RequestHandler } from "express";
import { parseTalentDirectoryQuery } from "./directory.schemas.js";
import { searchTalentDirectory } from "./directory.service.js";
import { getAuthenticatedUserId, respondError } from "../../shared/http.js";

export const searchTalentDirectoryController: RequestHandler = async (req, res, next) => {
  const parsedQuery = parseTalentDirectoryQuery(req.query);
  if (!parsedQuery.success) {
    respondError(res, 422, "VALIDATION_ERROR", "Query parameters are invalid.", parsedQuery.details);
    return;
  }

  try {
    res.json(await searchTalentDirectory(
      getAuthenticatedUserId(req, "Talent directory"),
      parsedQuery.data,
    ));
  } catch (error) {
    next(error);
  }
};
