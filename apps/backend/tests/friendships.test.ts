import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { after, test } from "node:test";
import express from "express";
import { friendsRouter } from "../src/modules/friends/friends.routes.js";
import {
  parseFriendMutationBody,
  parseSendFriendRequestBody,
} from "../src/modules/friends/friends.schemas.js";

async function requestFriendEndpoint(
  role?: "TALENT" | "ADMIN",
  options?: RequestInit,
  path = "/friends/requests",
) {
  const app = express();
  app.use(express.json());
  if (role) {
    app.use((req, _res, next) => {
      req.user = { id: randomUUID(), email: "route-test@example.test", role };
      next();
    });
  }
  app.use("/", friendsRouter);

  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  try {
    return await fetch(`http://127.0.0.1:${address.port}${path}`, options);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
}

test("friend mutation body parser permits empty bodies and rejects all fields", () => {
  const recipientId = randomUUID();
  assert.deepEqual(parseSendFriendRequestBody({ recipientId }), {
    success: true,
    data: { recipientId },
  });
  for (const body of [
    {},
    { recipientId: "not-a-uuid" },
    { recipientId, requesterId: randomUUID() },
    { recipientId, role: "ADMIN" },
    { recipientId, status: "PENDING" },
    null,
  ]) {
    assert.equal(parseSendFriendRequestBody(body).success, false);
  }

  assert.deepEqual(parseFriendMutationBody(undefined), { success: true });
  assert.deepEqual(parseFriendMutationBody({}), { success: true });
  for (const body of [
    { requesterId: randomUUID() },
    { recipientId: randomUUID() },
    { role: "ADMIN" },
    { status: "ACCEPTED" },
    null,
  ]) {
    assert.equal(parseFriendMutationBody(body).success, false);
  }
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

  const missingRecipient = await requestFriendEndpoint("TALENT", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  assert.equal(missingRecipient.status, 422);
  const missingBody = await missingRecipient.json() as { error?: { code?: string } };
  assert.equal(missingBody.error?.code, "VALIDATION_ERROR");

  const invalidRecipient = await requestFriendEndpoint("TALENT", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ recipientId: "not-a-uuid" }),
  });
  assert.equal(invalidRecipient.status, 422);
  const invalidBody = await invalidRecipient.json() as { error?: { code?: string } };
  assert.equal(invalidBody.error?.code, "VALIDATION_ERROR");

  for (const action of ["accept", "cancel"]) {
    const responseWithInvalidId = await requestFriendEndpoint(
      "TALENT",
      { method: action === "accept" ? "PATCH" : "DELETE" },
      `/friends/requests/not-a-uuid${action === "accept" ? "/accept" : ""}`,
    );
    assert.equal(responseWithInvalidId.status, 422);
    const invalidRequestIdBody = await responseWithInvalidId.json() as { error?: { code?: string } };
    assert.equal(invalidRequestIdBody.error?.code, "VALIDATION_ERROR");

    const responseWithStatus = await requestFriendEndpoint(
      "TALENT",
      {
        method: action === "accept" ? "PATCH" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: action === "accept" ? "ACCEPTED" : "REJECTED" }),
      },
      `/friends/requests/${randomUUID()}${action === "accept" ? "/accept" : ""}`,
    );
    assert.equal(responseWithStatus.status, 422);
    const statusBody = await responseWithStatus.json() as { error?: { code?: string } };
    assert.equal(statusBody.error?.code, "VALIDATION_ERROR");
  }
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
  const [{ prisma }, friendships, friendshipRepository] = await Promise.all([
    import("../src/database/client.js"),
    import("../src/modules/friends/friends.service.js"),
    import("../src/modules/friends/friends.repository.js"),
  ]);

  after(async () => {
    await prisma.$disconnect();
  });

  test("friend requests enforce ownership, conflicts, and lifecycle actions", async () => {
    const emails = Array.from({ length: 4 }, () => `friends-test-${randomUUID()}@example.test`);
    const users = await Promise.all(emails.slice(0, 3).map((email) => prisma.user.create({
      data: {
        email,
        password: "unused-test-password",
        studentProfile: {
          create: {
            firstName: "Test",
            lastName: "Talent",
          },
        },
      },
      select: { id: true },
    })));
    const [requester, recipient, thirdUser] = users;
    assert.ok(requester && recipient && thirdUser);
    const inactiveUser = await prisma.user.create({
      data: { email: emails[3]!, password: "unused-test-password", isActive: false },
      select: { id: true },
    });
    await prisma.friendRequest.create({
      data: {
        requesterId: requester.id,
        recipientId: inactiveUser.id,
        status: "ACCEPTED",
      },
    });

    try {
      const request = await friendships.sendFriendRequest(requester.id, recipient.id);
      assert.deepEqual(request, {
        id: request.id,
        status: "PENDING",
        recipient: { id: recipient.id, firstName: "Test", lastName: "Talent" },
      });
      assert.equal((await friendships.listIncomingRequests(recipient.id)).requests.length, 1);
      assert.equal(await friendshipRepository.areAcceptedFriends(requester.id, recipient.id), false);
      assert.equal((await friendships.listIncomingRequests(recipient.id)).nextCursor, null);
      assert.equal((await friendships.listOutgoingRequests(requester.id)).requests.length, 1);
      assert.equal((await friendships.listIncomingRequests(requester.id)).requests.length, 0);

      await assert.rejects(
        friendships.sendFriendRequest(requester.id, requester.id),
        friendships.SelfFriendRequestError,
      );
      await assert.rejects(
        friendships.sendFriendRequest(requester.id, inactiveUser.id),
        friendships.FriendRequestTargetNotFoundError,
      );
      await assert.rejects(
        friendships.sendFriendRequest(requester.id, recipient.id),
        friendships.FriendRequestConflictError,
      );
      await assert.rejects(
        friendships.sendFriendRequest(recipient.id, requester.id),
        friendships.FriendRequestConflictError,
      );
      await assert.rejects(
        friendships.acceptFriendRequest(requester.id, request.id),
        friendships.FriendRequestNotFoundError,
      );

      await friendships.acceptFriendRequest(recipient.id, request.id);
      assert.equal(await friendshipRepository.areAcceptedFriends(requester.id, recipient.id), true);
      assert.equal(await friendshipRepository.areAcceptedFriends(recipient.id, requester.id), true);
      const requesterFriends = await friendships.listFriends(requester.id);
      assert.equal(requesterFriends.friends.length, 1);
      assert.equal(requesterFriends.friends[0]?.id, request.id);
      assert.equal(requesterFriends.friends[0]?.userId, recipient.id);
      assert.ok(requesterFriends.friends[0]?.updatedAt instanceof Date);
      assert.equal((await friendships.listFriends(recipient.id)).friends[0]?.userId, requester.id);
      await assert.rejects(
        friendships.sendFriendRequest(requester.id, recipient.id),
        friendships.FriendRequestConflictError,
      );
      await assert.rejects(
        friendships.acceptFriendRequest(recipient.id, request.id),
        friendships.FriendRequestConflictError,
      );

      await friendships.removeFriend(recipient.id, requester.id);
      assert.equal(await friendshipRepository.areAcceptedFriends(requester.id, recipient.id), false);
      assert.equal((await friendships.listFriends(requester.id)).friends.length, 0);
      await assert.rejects(
        friendships.removeFriend(requester.id, recipient.id),
        friendships.FriendshipNotFoundError,
      );

      const newRequest = await friendships.sendFriendRequest(thirdUser.id, requester.id);
      assert.equal((await friendships.listIncomingRequests(requester.id)).requests[0]?.id, newRequest.id);
      assert.equal((await friendships.listOutgoingRequests(requester.id)).requests.length, 0);
      await assert.rejects(
        friendships.declineFriendRequest(thirdUser.id, newRequest.id),
        friendships.FriendRequestNotFoundError,
      );
      await friendships.declineFriendRequest(requester.id, newRequest.id);
      assert.equal((await friendships.listIncomingRequests(requester.id)).requests.length, 0);

      const cancellableRequest = await friendships.sendFriendRequest(requester.id, thirdUser.id);
      await assert.rejects(
        friendships.cancelFriendRequest(thirdUser.id, cancellableRequest.id),
        friendships.FriendRequestNotFoundError,
      );
      await friendships.cancelFriendRequest(requester.id, cancellableRequest.id);
      assert.equal((await friendships.listOutgoingRequests(requester.id)).requests.length, 0);
    } finally {
      await prisma.user.deleteMany({ where: { email: { in: emails } } });
    }
  });
}
