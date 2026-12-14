import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { after, test } from "node:test";
import { WebSocket } from "ws";

type PresenceEvent = {
  type: string;
  userId?: string;
  status?: string;
  onlineUserIds?: string[];
  conversationId?: string;
  readerId?: string;
  lastReadAt?: string;
};

type PresenceClient = {
  socket: WebSocket;
  events: PresenceEvent[];
};

async function waitForPresenceEvent(
  client: PresenceClient,
  predicate: (event: PresenceEvent) => boolean,
  timeoutMs = 5000,
): Promise<PresenceEvent> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const index = client.events.findIndex(predicate);
    if (index >= 0) return client.events.splice(index, 1)[0]!;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error("Timed out waiting for a messaging presence event.");
}

const messagingTestDatabaseUrl = process.env.AUTH_TEST_DATABASE_URL;

if (!messagingTestDatabaseUrl) {
  test("messaging behavior requires AUTH_TEST_DATABASE_URL", { skip: true }, () => {});
} else {
  const testDatabaseName = decodeURIComponent(new URL(messagingTestDatabaseUrl).pathname.slice(1));
  if (!/test/i.test(testDatabaseName)) {
    throw new Error("AUTH_TEST_DATABASE_URL must point to a dedicated database with 'test' in its name.");
  }

  process.env.DATABASE_URL = messagingTestDatabaseUrl;
  const [{ prisma }, messages, messageErrors, friendships] = await Promise.all([
    import("../src/database/client.js"),
    import("../src/modules/messages/messages.service.js"),
    import("../src/modules/messages/messages.errors.js"),
    import("../src/modules/friends/friends.service.js"),
  ]);
  const { parseMessagePaginationQuery } = await import("../src/modules/messages/messages.schemas.js");
  const { attachMessagesWebSocket, closeMessagesWebSocket } =
    await import("../src/modules/messages/messages.websocket.js");

  after(async () => {
    await prisma.$disconnect();
  });

  test("messaging is available only while participants are accepted friends", async () => {
    const emails = Array.from({ length: 3 }, () => `messages-test-${randomUUID()}@example.test`);
    const users = await Promise.all(emails.map((email) => prisma.user.create({
      data: { email, password: "unused-test-password" },
      select: { id: true },
    })));
    const [first, second, unrelated] = users;
    assert.ok(first && second && unrelated);

    try {
      await assert.rejects(
        messages.startConversation(first.id, second.id),
        messageErrors.MessageFriendshipRequiredError,
      );
      assert.deepEqual(
        await messages.listConversations(first.id, { limit: 30, cursor: null }),
        { conversations: [], nextCursor: null },
      );

      const request = await friendships.sendFriendRequest(first.id, second.id);
      await friendships.acceptFriendRequest(second.id, request.id);

      const conversation = await messages.startConversation(first.id, second.id);
      assert.deepEqual(
        [conversation.participantAId, conversation.participantBId],
        [first.id, second.id].sort(),
      );
      await messages.sendMessage(conversation.id, first.id, "Older message");
      await messages.sendMessage(conversation.id, first.id, "Newer message");

      const requestForOtherFriend = await friendships.sendFriendRequest(first.id, unrelated.id);
      await friendships.acceptFriendRequest(unrelated.id, requestForOtherFriend.id);
      const otherConversation = await messages.startConversation(first.id, unrelated.id);

      const noPeerReadPage = await messages.listMessages(conversation.id, second.id, {
        limit: 30,
        cursor: null,
      });
      assert.equal(noPeerReadPage.peerReadAt, null);

      const firstReadAt = new Date("2026-12-11T10:30:00.000Z");
      const secondReadAt = new Date("2026-12-11T11:00:00.000Z");
      await Promise.all([
        prisma.conversationParticipant.updateMany({
          where: { conversationId: conversation.id, userId: first.id },
          data: { lastReadAt: firstReadAt },
        }),
        prisma.conversationParticipant.updateMany({
          where: { conversationId: conversation.id, userId: second.id },
          data: { lastReadAt: secondReadAt },
        }),
      ]);

      const firstConversationPage = await messages.listConversations(first.id, { limit: 1, cursor: null });
      assert.equal(firstConversationPage.conversations.length, 1);
      assert.ok(firstConversationPage.nextCursor);
      const conversationCursor = parseMessagePaginationQuery({ cursor: firstConversationPage.nextCursor });
      assert.equal(conversationCursor.success, true);
      if (!conversationCursor.success) return;
      const secondConversationPage = await messages.listConversations(first.id, {
        limit: 1,
        cursor: conversationCursor.data.cursor,
      });
      assert.equal(secondConversationPage.conversations.length, 1);
      assert.equal(secondConversationPage.nextCursor, null);
      assert.notEqual(firstConversationPage.conversations[0]?.id, secondConversationPage.conversations[0]?.id);

      const firstMessagePage = await messages.listMessages(conversation.id, second.id, {
        limit: 1,
        cursor: null,
      });
      assert.equal(firstMessagePage.peerReadAt, firstReadAt.toISOString());
      assert.equal(firstMessagePage.messages.length, 1);
      assert.ok(firstMessagePage.nextCursor);
      const messageCursor = parseMessagePaginationQuery({ cursor: firstMessagePage.nextCursor });
      assert.equal(messageCursor.success, true);
      if (!messageCursor.success) return;
      const olderMessagePage = await messages.listMessages(conversation.id, second.id, {
        limit: 1,
        cursor: messageCursor.data.cursor,
      });
      assert.deepEqual(
        [firstMessagePage.messages[0]?.text, olderMessagePage.messages[0]?.text].sort(),
        ["Newer message", "Older message"],
      );
      assert.equal(olderMessagePage.nextCursor, null);
      await prisma.conversationParticipant.deleteMany({
        where: { conversationId: conversation.id, userId: first.id },
      });
      assert.equal(
        (await messages.listMessages(conversation.id, second.id, { limit: 30, cursor: null })).peerReadAt,
        null,
      );
      await prisma.conversationParticipant.upsert({
        where: { conversationId_userId: { conversationId: conversation.id, userId: first.id } },
        create: { conversationId: conversation.id, userId: first.id, lastReadAt: firstReadAt },
        update: { lastReadAt: firstReadAt },
      });
      assert.equal(
        (await messages.listConversations(second.id, { limit: 30, cursor: null }))
          .conversations.find(({ id }) => id === conversation.id)?.unread,
        true,
      );
      await messages.markConversationRead(conversation.id, second.id);
      assert.equal(
        (await messages.listConversations(second.id, { limit: 30, cursor: null }))
          .conversations.find(({ id }) => id === conversation.id)?.unread,
        false,
      );

      await friendships.removeFriend(first.id, second.id);
      await assert.rejects(
        messages.startConversation(first.id, second.id),
        messageErrors.MessageFriendshipRequiredError,
      );
      assert.deepEqual(
        (await messages.listConversations(first.id, { limit: 30, cursor: null })).conversations.map(({ id }) => id),
        [otherConversation.id],
      );
      await assert.rejects(
        messages.listMessages(conversation.id, first.id, { limit: 30, cursor: null }),
        messageErrors.MessageConversationNotFoundError,
      );
      await assert.rejects(
        messages.sendMessage(conversation.id, first.id, "No longer allowed"),
        messageErrors.MessageConversationNotFoundError,
      );
      await assert.rejects(
        messages.markConversationRead(conversation.id, first.id),
        messageErrors.MessageConversationNotFoundError,
      );

      await prisma.user.update({
        where: { id: unrelated.id },
        data: { isActive: false },
      });
      assert.deepEqual(
        await messages.listConversations(first.id, { limit: 30, cursor: null }),
        { conversations: [], nextCursor: null },
      );
    } finally {
      await prisma.user.deleteMany({ where: { email: { in: emails } } });
    }
  });

  test("WebSocket presence is scoped to friends and tracks multiple connections", async () => {
    const emails = Array.from({ length: 3 }, () => `presence-test-${randomUUID()}@example.test`);
    const users = await Promise.all(emails.map((email) => prisma.user.create({
      data: { email, password: "unused-test-password", emailVerified: true },
      select: { id: true },
    })));
    const [first, friend, unrelated] = users;
    assert.ok(first && friend && unrelated);

    const friendRequest = await friendships.sendFriendRequest(first.id, friend.id);
    await friendships.acceptFriendRequest(friend.id, friendRequest.id);

    const server = createServer();
    const clients: PresenceClient[] = [];
    attachMessagesWebSocket(server);
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const port = address.port;

    async function connect(userId: string): Promise<PresenceClient> {
      const sessionToken = randomBytes(32).toString("base64url");
      await prisma.session.create({
        data: {
          userId,
          token: createHash("sha256").update(sessionToken).digest("hex"),
          expiresAt: new Date(Date.now() + 60_000),
        },
      });

      const socket = new WebSocket(`ws://127.0.0.1:${port}/api/chat/ws`, {
        headers: { Cookie: `sid=${sessionToken}` },
      });
      const client: PresenceClient = { socket, events: [] };
      socket.on("message", (data) => {
        const event: unknown = JSON.parse(data.toString());
        if (typeof event === "object" && event !== null && !Array.isArray(event)) {
          client.events.push(event as PresenceEvent);
        }
      });
      clients.push(client);
      await once(socket, "open");
      return client;
    }

    try {
      const firstClient = await connect(first.id);
      assert.deepEqual(
        (await waitForPresenceEvent(firstClient, ({ type }) => type === "presence.snapshot")).onlineUserIds,
        [],
      );

      const unrelatedClient = await connect(unrelated.id);
      assert.deepEqual(
        (await waitForPresenceEvent(unrelatedClient, ({ type }) => type === "presence.snapshot")).onlineUserIds,
        [],
      );

      const friendClient = await connect(friend.id);
      assert.ok(
        (await waitForPresenceEvent(friendClient, ({ type }) => type === "presence.snapshot"))
          .onlineUserIds?.includes(first.id),
      );
      await waitForPresenceEvent(
        firstClient,
        (event) => event.type === "presence.changed" && event.userId === friend.id && event.status === "online",
      );

      const secondFriendClient = await connect(friend.id);
      assert.ok(
        (await waitForPresenceEvent(secondFriendClient, ({ type }) => type === "presence.snapshot"))
          .onlineUserIds?.includes(first.id),
      );

      const conversation = await messages.startConversation(first.id, friend.id);
      await messages.sendMessage(conversation.id, first.id, "Read receipt integration test");
      await messages.markConversationRead(conversation.id, friend.id);
      const readEvent = await waitForPresenceEvent(
        firstClient,
        (event) => event.type === "conversation.read" && event.conversationId === conversation.id,
      );
      assert.equal(readEvent.readerId, friend.id);
      assert.ok(readEvent.lastReadAt);

      const firstFriendClosed = once(friendClient.socket, "close");
      friendClient.socket.close();
      await firstFriendClosed;
      await new Promise((resolve) => setTimeout(resolve, 1200));
      assert.equal(firstClient.events.some((event) =>
        event.type === "presence.changed" && event.userId === friend.id && event.status === "offline"), false);

      const lastFriendClosed = once(secondFriendClient.socket, "close");
      secondFriendClient.socket.close();
      await lastFriendClosed;
      await waitForPresenceEvent(
        firstClient,
        (event) => event.type === "presence.changed" && event.userId === friend.id && event.status === "offline",
      );
    } finally {
      await Promise.all(clients.map(async ({ socket }) => {
        if (socket.readyState === WebSocket.CLOSED) return;
        const closed = once(socket, "close");
        socket.close();
        await closed;
      }));
      await closeMessagesWebSocket();
      await new Promise<void>((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
      });
      await prisma.user.deleteMany({ where: { email: { in: emails } } });
    }
  });
}
