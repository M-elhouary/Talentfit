import { Prisma } from "@prisma/client";
import {
  acceptFriendRequest as acceptFriendRequestRecord,
  cancelFriendRequest as cancelFriendRequestRecord,
  createFriendRequest,
  declineFriendRequest as declineFriendRequestRecord,
  findActiveUser,
  findFriendConnection,
  findIncomingFriendRequest,
  findOutgoingFriendRequest,
  listFriends as listFriendsRecords,
  listIncomingRequests as listIncomingRequestRecords,
  listOutgoingRequests as listOutgoingRequestRecords,
  removeFriend as removeFriendRecord,
} from "./friends.repository.js";

export class FriendRequestTargetNotFoundError extends Error {
  constructor() {
    super("The requested user was not found or is inactive.");
    this.name = "FriendRequestTargetNotFoundError";
  }
}

export class SelfFriendRequestError extends Error {
  constructor() {
    super("You cannot send a friend request to yourself.");
    this.name = "SelfFriendRequestError";
  }
}

export class FriendRequestConflictError extends Error {
  constructor(message = "A friend request or friendship already exists for these users.") {
    super(message);
    this.name = "FriendRequestConflictError";
  }
}

export class FriendRequestNotFoundError extends Error {
  constructor() {
    super("The friend request was not found.");
    this.name = "FriendRequestNotFoundError";
  }
}

export class FriendshipNotFoundError extends Error {
  constructor() {
    super("The friendship was not found.");
    this.name = "FriendshipNotFoundError";
  }
}

export async function sendFriendRequest(currentUserId: string, recipientId: string) {
  if (currentUserId.toLowerCase() === recipientId.toLowerCase()) {
    throw new SelfFriendRequestError();
  }

  const recipient = await findActiveUser(recipientId);
  if (!recipient) throw new FriendRequestTargetNotFoundError();

  const existingConnection = await findFriendConnection(currentUserId, recipient.id);
  if (existingConnection) throw new FriendRequestConflictError();

  try {
    const request = await createFriendRequest(currentUserId, recipient.id);
    return {
      id: request.id,
      status: request.status,
      recipient: {
        id: request.recipient.id,
        firstName: request.recipient.studentProfile?.firstName ?? null,
        lastName: request.recipient.studentProfile?.lastName ?? null,
      },
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new FriendRequestConflictError();
    }
    throw error;
  }
}

export function listFriends(currentUserId: string) {
  return listFriendsRecords(currentUserId).then((friends) => ({ friends }));
}

export function listIncomingRequests(currentUserId: string) {
  return listIncomingRequestRecords(currentUserId).then((requests) => ({ requests, nextCursor: null }));
}

export function listOutgoingRequests(currentUserId: string) {
  return listOutgoingRequestRecords(currentUserId).then((requests) => ({ requests, nextCursor: null }));
}

export async function acceptFriendRequest(currentUserId: string, requestId: string): Promise<void> {
  const request = await findIncomingFriendRequest(requestId, currentUserId);
  if (!request) throw new FriendRequestNotFoundError();
  if (request.status !== "PENDING") {
    throw new FriendRequestConflictError("The friend request is no longer pending.");
  }

  const accepted = await acceptFriendRequestRecord(requestId, currentUserId, new Date());
  if (accepted.count !== 1) {
    const currentRequest = await findIncomingFriendRequest(requestId, currentUserId);
    if (!currentRequest) throw new FriendRequestNotFoundError();
    throw new FriendRequestConflictError("The friend request is no longer pending.");
  }
}

export async function cancelFriendRequest(currentUserId: string, requestId: string): Promise<void> {
  const request = await findOutgoingFriendRequest(requestId, currentUserId);
  if (!request) throw new FriendRequestNotFoundError();
  if (request.status !== "PENDING") {
    throw new FriendRequestConflictError("Only pending requests can be canceled.");
  }

  const canceled = await cancelFriendRequestRecord(requestId, currentUserId);
  if (canceled.count !== 1) {
    const currentRequest = await findOutgoingFriendRequest(requestId, currentUserId);
    if (!currentRequest) throw new FriendRequestNotFoundError();
    throw new FriendRequestConflictError("The friend request is no longer pending.");
  }
}

export async function declineFriendRequest(currentUserId: string, requestId: string): Promise<void> {
  const request = await findIncomingFriendRequest(requestId, currentUserId);
  if (!request) throw new FriendRequestNotFoundError();
  if (request.status !== "PENDING") {
    throw new FriendRequestConflictError("Only pending requests can be declined.");
  }

  const declined = await declineFriendRequestRecord(requestId, currentUserId);
  if (declined.count !== 1) {
    const currentRequest = await findIncomingFriendRequest(requestId, currentUserId);
    if (!currentRequest) throw new FriendRequestNotFoundError();
    throw new FriendRequestConflictError("The friend request is no longer pending.");
  }
}

export async function cancelOrDeclineFriendRequest(currentUserId: string, requestId: string): Promise<void> {
  const outgoingRequest = await findOutgoingFriendRequest(requestId, currentUserId);
  if (outgoingRequest) {
    await cancelFriendRequest(currentUserId, requestId);
    return;
  }

  const incomingRequest = await findIncomingFriendRequest(requestId, currentUserId);
  if (incomingRequest) {
    await declineFriendRequest(currentUserId, requestId);
    return;
  }

  throw new FriendRequestNotFoundError();
}

export async function removeFriend(currentUserId: string, friendId: string): Promise<void> {
  if (currentUserId.toLowerCase() === friendId.toLowerCase()) {
    throw new FriendshipNotFoundError();
  }
  const deleted = await removeFriendRecord(currentUserId, friendId);
  if (deleted.count !== 1) throw new FriendshipNotFoundError();
}
