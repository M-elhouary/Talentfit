import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { privateNoStore } from "../../middleware/private-no-store.js";
import {
  getInterviewTopicsController,
  setInterviewTopicStatusController,
  getTopicTrainingController,
  sendTopicTrainingMessageController,
} from "./preparation.controller.js";

export const interviewPreparationRouter = Router();

interviewPreparationRouter.use(requireAuth);
interviewPreparationRouter.use(privateNoStore);

interviewPreparationRouter.get("/topics", getInterviewTopicsController);
interviewPreparationRouter.patch("/topics/:topicId/status", setInterviewTopicStatusController);
interviewPreparationRouter.get("/topics/:topicId/training", getTopicTrainingController);
interviewPreparationRouter.post("/topics/:topicId/training/messages", sendTopicTrainingMessageController);
