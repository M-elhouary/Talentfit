import { Router } from "express";
import { requireRole } from "../../middleware/auth.js";
import {
  acceptFriendRequestController,
  cancelOrDeclineFriendRequestController,
  getFriendsController,
  getIncomingFriendRequestsController,
  getOutgoingFriendRequestsController,
  removeFriendshipController,
  sendFriendRequestController,
} from "./friends.controller.js";

export const friendsRouter = Router();

friendsRouter.use(requireRole("TALENT"));
friendsRouter.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

friendsRouter.get("/friends", getFriendsController);
friendsRouter.get("/friends/requests/incoming", getIncomingFriendRequestsController);
friendsRouter.get("/friends/requests/outgoing", getOutgoingFriendRequestsController);
friendsRouter.post("/friends/requests", sendFriendRequestController);
friendsRouter.patch("/friends/requests/:requestId/accept", acceptFriendRequestController);
friendsRouter.delete("/friends/requests/:requestId", cancelOrDeclineFriendRequestController);
friendsRouter.delete("/friends/:friendId", removeFriendshipController);
