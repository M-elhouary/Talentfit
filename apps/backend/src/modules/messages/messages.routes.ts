import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { privateNoStore } from "../../middleware/private-no-store.js";
import {
  listConversationsController,
  listMessagesController,
  markConversationReadController,
  sendMessageController,
  startConversationController,
} from "./messages.controller.js";

export const messagesRouter = Router();

messagesRouter.use(requireAuth);
messagesRouter.use(privateNoStore);

messagesRouter.get("/conversations", listConversationsController);
messagesRouter.post("/conversations", startConversationController);
messagesRouter.get("/conversations/:conversationId/messages", listMessagesController);
messagesRouter.post("/conversations/:conversationId/messages", sendMessageController);
messagesRouter.patch("/conversations/:conversationId/read", markConversationReadController);
