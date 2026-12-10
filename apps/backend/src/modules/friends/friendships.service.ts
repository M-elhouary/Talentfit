import { Prisma } from "@prisma/client";
import {
  acceptFriendRequest as acceptFriendRequestRecord,
  createFriendRequest,
  findFriendRequestById,
  listFriendships,
  listIncomingFriendRequests,
  listOutgoingFriendRequests,
  removeFriendship as removeFriendshipRecord,
} from "./friendships.repository.js";
import { prisma } from "../../database/client.js";

export class FriendRequestTargetNotFoundError extends Error {
  constructor() {
    super("The requested user was not found.");
    this.name = "FriendRequestTargetNotFoundError";
  }
}

export class SelfFriendRequestError extends Error {
  constructor() {
    super("You cannot send a friend request to yourself.");
    this.name = "SelfFriendRequestError";
  }
}

export class FriendConnectionAlreadyExistsError extends Error {
  constructor() {
    super("A friend request or friendship already exists for these users.");
    this.name = "FriendConnectionAlreadyExistsError";
  }
}

export class FriendRequestNotFoundError extends Error {
  constructor() {
    super("The friend request was not found.");
    this.name = "FriendRequestNotFoundError";
  }
}

export class CannotAcceptOwnFriendRequestError extends Error {
  constructor() {
    super("You cannot accept a friend request you sent.");
    this.name = "CannotAcceptOwnFriendRequestError";
  }
}

export class FriendRequestNotPendingError extends Error {
  constructor() {
    super("The friend request is no longer pending.");
    this.name = "FriendRequestNotPendingError";
  }
}

export class FriendshipNotFoundError extends Error {
  constructor() {
    super("The friendship was not found.");
    this.name = "FriendshipNotFoundError";
  }
}

export async function sendFriendRequest(requesterId: string, recipientId: string) {
  if (requesterId.toLowerCase() === recipientId.toLowerCase()) {
    throw new SelfFriendRequestError();
  }

  const recipient = await prisma.user.findUnique({
    where: { id: recipientId },
    select: { id: true },
  });
  if (!recipient) throw new FriendRequestTargetNotFoundError();

  try {
    return await createFriendRequest(requesterId, recipient.id);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new FriendConnectionAlreadyExistsError();
    }
    throw error;
  }
}

export function getIncomingFriendRequests(userId: string) {
  return listIncomingFriendRequests(userId);
}

export function getOutgoingFriendRequests(userId: string) {
  return listOutgoingFriendRequests(userId);
}

export function getFriends(userId: string) {
  return listFriendships(userId);
}

export async function acceptFriendRequest(requestId: string, userId: string) {
  const request = await findFriendRequestById(requestId);
  if (!request || (request.requesterId !== userId && request.recipientId !== userId)) {
    throw new FriendRequestNotFoundError();
  }
  if (request.requesterId === userId) {
    throw new CannotAcceptOwnFriendRequestError();
  }
  if (request.status !== "PENDING") {
    throw new FriendRequestNotPendingError();
  }

  const accepted = await acceptFriendRequestRecord(requestId, userId, new Date());
  if (accepted.count !== 1) throw new FriendRequestNotPendingError();
}

export async function removeFriendship(userId: string, friendUserId: string) {
  const deleted = await removeFriendshipRecord(userId, friendUserId);
  if (deleted.count !== 1) throw new FriendshipNotFoundError();
}
