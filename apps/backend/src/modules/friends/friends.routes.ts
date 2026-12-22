import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { privateNoStore } from "../../middleware/private-no-store.js";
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

friendsRouter.use(requireAuth);
friendsRouter.use(privateNoStore);

friendsRouter.get("/friends", getFriendsController);
friendsRouter.get("/friends/requests/incoming", getIncomingFriendRequestsController);
friendsRouter.get("/friends/requests/outgoing", getOutgoingFriendRequestsController);
friendsRouter.post("/friends/requests", sendFriendRequestController);
friendsRouter.patch("/friends/requests/:requestId/accept", acceptFriendRequestController);
friendsRouter.delete("/friends/requests/:requestId", cancelOrDeclineFriendRequestController);
friendsRouter.delete("/friends/:friendId", removeFriendshipController);
