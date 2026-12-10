import { Router } from "express";
import { requireRole } from "../../middleware/auth.js";
import {
  acceptFriendRequestController,
  getFriendsController,
  getIncomingFriendRequestsController,
  getOutgoingFriendRequestsController,
  removeFriendshipController,
  sendFriendRequestController,
} from "./friendships.controller.js";

export const friendshipsRouter = Router();

friendshipsRouter.use(requireRole("TALENT"));
friendshipsRouter.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

friendshipsRouter.get("/", getFriendsController);
friendshipsRouter.get("/requests/incoming", getIncomingFriendRequestsController);
friendshipsRouter.get("/requests/outgoing", getOutgoingFriendRequestsController);
friendshipsRouter.post("/requests", sendFriendRequestController);
friendshipsRouter.post("/requests/:requestId/accept", acceptFriendRequestController);
friendshipsRouter.delete("/:friendUserId", removeFriendshipController);
