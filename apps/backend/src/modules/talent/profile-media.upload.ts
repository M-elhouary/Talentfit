import multer, { MulterError } from "multer";
import type { RequestHandler } from "express";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0, parts: 1 },
});

export const uploadProfileFile: RequestHandler = (req, res, next) => {
  upload.single("file")(req, res, (error?: unknown) => {
    if (error instanceof MulterError) {
      const tooLarge = error.code === "LIMIT_FILE_SIZE";
      res.status(tooLarge ? 413 : 422).json({
        error: {
          code: tooLarge ? "FILE_TOO_LARGE" : "VALIDATION_ERROR",
          message: tooLarge ? "File must be no larger than 5 MB." : "Upload must contain one file in the file field.",
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    if (error) {
      next(error);
      return;
    }
    next();
  });
};
