import { prisma } from "../../database/client.js";

export async function findActiveUser(userId: string) {
  return prisma.user.findFirst({
    where: { id: userId, isActive: true },
    select: { id: true },
  });
}

export async function findFriendConnection(firstUserId: string, secondUserId: string) {
  return prisma.friendRequest.findFirst({
    where: {
      OR: [
        { requesterId: firstUserId, recipientId: secondUserId },
        { requesterId: secondUserId, recipientId: firstUserId },
      ],
    },
    select: { id: true, status: true },
  });
}

export async function areAcceptedFriends(firstUserId: string, secondUserId: string): Promise<boolean> {
  const friendship = await prisma.friendRequest.findFirst({
    where: {
      status: "ACCEPTED",
      OR: [
        { requesterId: firstUserId, recipientId: secondUserId },
        { requesterId: secondUserId, recipientId: firstUserId },
      ],
    },
    select: { id: true },
  });
  return friendship !== null;
}

export async function createFriendRequest(requesterId: string, recipientId: string) {
  return prisma.friendRequest.create({
    data: {
      requesterId,
      recipientId,
    },
    select: {
      id: true,
      status: true,
      recipient: {
        select: {
          id: true,
          studentProfile: {
            select: { firstName: true, lastName: true },
          },
        },
      },
    },
  });
}

export async function listIncomingRequests(userId: string) {
  return prisma.friendRequest.findMany({
    where: { recipientId: userId, status: "PENDING" },
    orderBy: { createdAt: "desc" },
    select: { id: true, requesterId: true, recipientId: true, createdAt: true },
  });
}

export async function listOutgoingRequests(userId: string) {
  return prisma.friendRequest.findMany({
    where: { requesterId: userId, status: "PENDING" },
    orderBy: { createdAt: "desc" },
    select: { id: true, requesterId: true, recipientId: true, createdAt: true },
  });
}

export async function listFriends(userId: string) {
  const friendships = await prisma.friendRequest.findMany({
    where: {
      status: "ACCEPTED",
      OR: [
        { requesterId: userId, recipient: { is: { isActive: true } } },
        { recipientId: userId, requester: { is: { isActive: true } } },
      ],
    },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      requesterId: true,
      recipientId: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return friendships.map(({ requesterId, recipientId, ...friendship }) => ({
    ...friendship,
    userId: requesterId === userId ? recipientId : requesterId,
  }));
}

export async function findIncomingFriendRequest(requestId: string, recipientId: string) {
  return prisma.friendRequest.findFirst({
    where: { id: requestId, recipientId },
    select: { id: true, requesterId: true, recipientId: true, status: true },
  });
}

export async function findOutgoingFriendRequest(requestId: string, requesterId: string) {
  return prisma.friendRequest.findFirst({
    where: { id: requestId, requesterId },
    select: { id: true, requesterId: true, recipientId: true, status: true },
  });
}

export async function acceptFriendRequest(requestId: string, recipientId: string, updatedAt: Date) {
  return prisma.$transaction((transaction) => transaction.friendRequest.updateMany({
    where: { id: requestId, recipientId, status: "PENDING" },
    data: { status: "ACCEPTED", updatedAt },
  }));
}

export async function cancelFriendRequest(requestId: string, requesterId: string) {
  return prisma.$transaction((transaction) => transaction.friendRequest.deleteMany({
    where: { id: requestId, requesterId, status: "PENDING" },
  }));
}

export async function declineFriendRequest(requestId: string, recipientId: string) {
  return prisma.$transaction((transaction) => transaction.friendRequest.deleteMany({
    where: { id: requestId, recipientId, status: "PENDING" },
  }));
}

export async function removeFriend(userId: string, friendId: string) {
  return prisma.$transaction((transaction) => transaction.friendRequest.deleteMany({
    where: {
      status: "ACCEPTED",
      OR: [
        { requesterId: userId, recipientId: friendId },
        { requesterId: friendId, recipientId: userId },
      ],
    },
  }));
}
