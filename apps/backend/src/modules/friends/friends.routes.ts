import { Router } from "express";
import { requireRole } from "../../middleware/auth.js";
import {
  acceptFriendRequestController,
  cancelFriendRequestController,
  getFriendsController,
  getIncomingFriendRequestsController,
  getOutgoingFriendRequestsController,
  missingRecipientIdController,
  rejectFriendRequestController,
  removeFriendshipController,
  sendFriendRequestController,
} from "./friends.controller.js";

export const friendsRouter = Router();

friendsRouter.use(requireRole("TALENT"));
friendsRouter.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

friendsRouter.get("/", getFriendsController);
friendsRouter.get("/requests/incoming", getIncomingFriendRequestsController);
friendsRouter.get("/requests/outgoing", getOutgoingFriendRequestsController);
friendsRouter.post("/requests", missingRecipientIdController);
friendsRouter.post("/requests/:recipientId", sendFriendRequestController);
friendsRouter.post("/requests/:requestId/accept", acceptFriendRequestController);
friendsRouter.post("/requests/:requestId/cancel", cancelFriendRequestController);
friendsRouter.post("/requests/:requestId/reject", rejectFriendRequestController);
friendsRouter.delete("/:friendUserId", removeFriendshipController);
