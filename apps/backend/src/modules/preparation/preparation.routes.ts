import { Router } from "express";
import { requireRole } from "../../middleware/auth.js";
import {
  getInterviewTopicsController,
  setInterviewTopicStatusController,
  getTopicTrainingController,
  sendTopicTrainingMessageController,
} from "./preparation.controller.js";

export const interviewPreparationRouter = Router();

interviewPreparationRouter.use(requireRole("TALENT"));
interviewPreparationRouter.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

interviewPreparationRouter.get("/topics", getInterviewTopicsController);
interviewPreparationRouter.patch("/topics/:topicId/status", setInterviewTopicStatusController);
interviewPreparationRouter.get("/topics/:topicId/training", getTopicTrainingController);
interviewPreparationRouter.post("/topics/:topicId/training/messages", sendTopicTrainingMessageController);
