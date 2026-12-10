import { prisma } from "../../database/client.js";

export function getFriendPairKey(firstUserId: string, secondUserId: string): string {
  return [firstUserId.toLowerCase(), secondUserId.toLowerCase()].sort().join(":");
}

export async function createFriendRequest(requesterId: string, recipientId: string) {
  return prisma.friendship.create({
    data: {
      requesterId,
      recipientId,
      pairKey: getFriendPairKey(requesterId, recipientId),
    },
    select: {
      id: true,
      requesterId: true,
      recipientId: true,
      createdAt: true,
    },
  });
}

export async function listIncomingFriendRequests(userId: string) {
  return prisma.friendship.findMany({
    where: { recipientId: userId, status: "PENDING" },
    orderBy: { createdAt: "desc" },
    select: { id: true, requesterId: true, recipientId: true, createdAt: true },
  });
}

export async function listOutgoingFriendRequests(userId: string) {
  return prisma.friendship.findMany({
    where: { requesterId: userId, status: "PENDING" },
    orderBy: { createdAt: "desc" },
    select: { id: true, requesterId: true, recipientId: true, createdAt: true },
  });
}

export async function listFriendships(userId: string) {
  const friendships = await prisma.friendship.findMany({
    where: {
      status: "ACCEPTED",
      OR: [{ requesterId: userId }, { recipientId: userId }],
    },
    orderBy: { acceptedAt: "desc" },
    select: {
      id: true,
      requesterId: true,
      recipientId: true,
      createdAt: true,
      acceptedAt: true,
    },
  });

  return friendships.map(({ requesterId, recipientId, ...friendship }) => ({
    ...friendship,
    userId: requesterId === userId ? recipientId : requesterId,
  }));
}

export async function findFriendshipById(friendshipId: string) {
  return prisma.friendship.findUnique({
    where: { id: friendshipId },
    select: { id: true, requesterId: true, recipientId: true, status: true },
  });
}

export async function acceptFriendRequest(requestId: string, recipientId: string, acceptedAt: Date) {
  return prisma.friendship.updateMany({
    where: { id: requestId, recipientId, status: "PENDING" },
    data: { status: "ACCEPTED", acceptedAt },
  });
}

export async function removeFriendship(userId: string, friendUserId: string) {
  return prisma.friendship.deleteMany({
    where: {
      status: "ACCEPTED",
      OR: [
        { requesterId: userId, recipientId: friendUserId },
        { requesterId: friendUserId, recipientId: userId },
      ],
    },
  });
}
