import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { after, test } from "node:test";
import express from "express";
import { friendshipsRouter } from "../src/modules/friends/friendships.routes.js";
import { parseFriendRequestBody } from "../src/modules/friends/friendships.schemas.js";

async function requestFriendEndpoint(role?: "TALENT" | "ADMIN", options?: RequestInit) {
  const app = express();
  app.use(express.json());
  if (role) {
    app.use((req, _res, next) => {
      req.user = { id: randomUUID(), email: "route-test@example.test", role };
      next();
    });
  }
  app.use("/friends", friendshipsRouter);

  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  try {
    return await fetch(`http://127.0.0.1:${address.port}/friends/requests`, options);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
}

test("friend request parser validates the recipient ID and rejects unknown fields", () => {
  const recipientId = randomUUID();
  assert.deepEqual(parseFriendRequestBody({ recipientId }), {
    success: true,
    data: { recipientId },
  });
  assert.equal(parseFriendRequestBody({ recipientId: "not-a-uuid" }).success, false);
  assert.equal(parseFriendRequestBody({ recipientId, requesterId: randomUUID() }).success, false);
  assert.equal(parseFriendRequestBody(null).success, false);
});

test("friend request endpoint requires a Talent and rejects caller IDs in the body", async () => {
  const unauthenticated = await requestFriendEndpoint();
  assert.equal(unauthenticated.status, 401);

  const admin = await requestFriendEndpoint("ADMIN");
  assert.equal(admin.status, 403);

  const response = await requestFriendEndpoint("TALENT", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ recipientId: randomUUID(), requesterId: randomUUID() }),
  });
  assert.equal(response.status, 422);
  const body = await response.json() as { error?: { code?: string } };
  assert.equal(body.error?.code, "VALIDATION_ERROR");
});

const friendsTestDatabaseUrl = process.env.AUTH_TEST_DATABASE_URL;

if (!friendsTestDatabaseUrl) {
  test("friendship behavior requires AUTH_TEST_DATABASE_URL", { skip: true }, () => {});
} else {
  const testDatabaseName = decodeURIComponent(new URL(friendsTestDatabaseUrl).pathname.slice(1));
  if (!/test/i.test(testDatabaseName)) {
    throw new Error("AUTH_TEST_DATABASE_URL must point to a dedicated database with 'test' in its name.");
  }

  process.env.DATABASE_URL = friendsTestDatabaseUrl;
  const [{ prisma }, friendships] = await Promise.all([
    import("../src/database/client.js"),
    import("../src/modules/friends/friendships.service.js"),
  ]);

  after(async () => {
    await prisma.$disconnect();
  });

  test("friend requests are directional, accept only by recipient, and can be removed by either friend", async () => {
    const emails = Array.from({ length: 3 }, () => `friends-test-${randomUUID()}@example.test`);
    const users = await Promise.all(emails.map((email) => prisma.user.create({
      data: { email, password: "unused-test-password" },
      select: { id: true },
    })));
    const [requester, recipient, thirdUser] = users;
    assert.ok(requester && recipient && thirdUser);

    try {
      const request = await friendships.sendFriendRequest(requester.id, recipient.id);
      assert.deepEqual(await friendships.getIncomingFriendRequests(recipient.id), [{
        id: request.id,
        requesterId: requester.id,
        recipientId: recipient.id,
        createdAt: request.createdAt,
      }]);
      assert.equal((await friendships.getOutgoingFriendRequests(requester.id)).length, 1);
      assert.equal((await friendships.getIncomingFriendRequests(requester.id)).length, 0);

      await assert.rejects(
        friendships.sendFriendRequest(requester.id, requester.id),
        friendships.SelfFriendRequestError,
      );
      await assert.rejects(
        friendships.sendFriendRequest(requester.id, recipient.id),
        friendships.FriendConnectionAlreadyExistsError,
      );
      await assert.rejects(
        friendships.sendFriendRequest(recipient.id, requester.id),
        friendships.FriendConnectionAlreadyExistsError,
      );
      await assert.rejects(
        friendships.acceptFriendRequest(request.id, requester.id),
        friendships.CannotAcceptOwnFriendRequestError,
      );

      await friendships.acceptFriendRequest(request.id, recipient.id);
      const requesterFriends = await friendships.getFriends(requester.id);
      assert.equal(requesterFriends.length, 1);
      assert.equal(requesterFriends[0]?.id, request.id);
      assert.equal(requesterFriends[0]?.userId, recipient.id);
      assert.ok(requesterFriends[0]?.acceptedAt instanceof Date);
      assert.equal((await friendships.getFriends(recipient.id))[0]?.userId, requester.id);
      await assert.rejects(
        friendships.sendFriendRequest(requester.id, recipient.id),
        friendships.FriendConnectionAlreadyExistsError,
      );

      await friendships.removeFriendship(recipient.id, requester.id);
      assert.equal((await friendships.getFriends(requester.id)).length, 0);
      await assert.rejects(
        friendships.removeFriendship(requester.id, recipient.id),
        friendships.FriendshipNotFoundError,
      );

      const newRequest = await friendships.sendFriendRequest(thirdUser.id, requester.id);
      assert.equal((await friendships.getIncomingFriendRequests(requester.id))[0]?.id, newRequest.id);
      assert.equal((await friendships.getOutgoingFriendRequests(requester.id)).length, 0);
    } finally {
      await prisma.user.deleteMany({ where: { email: { in: emails } } });
    }
  });
}
