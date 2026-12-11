import { Router } from "express";
import { requireRole } from "../../middleware/auth.js";
import {
  listConversationsController,
  listMessagesController,
  markConversationReadController,
  sendMessageController,
  startConversationController,
} from "./messages.controller.js";

export const messagesRouter = Router();

messagesRouter.use(requireRole("TALENT"));
messagesRouter.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

messagesRouter.get("/conversations", listConversationsController);
messagesRouter.post("/conversations", startConversationController);
messagesRouter.get("/conversations/:conversationId/messages", listMessagesController);
messagesRouter.post("/conversations/:conversationId/messages", sendMessageController);
messagesRouter.patch("/conversations/:conversationId/read", markConversationReadController);
