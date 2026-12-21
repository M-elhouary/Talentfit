import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { after, test } from "node:test";
import { WebSocket } from "ws";

const authTestDatabaseUrl = process.env.AUTH_TEST_DATABASE_URL;

if (!authTestDatabaseUrl) {
  test("WebSocket session invalidation requires AUTH_TEST_DATABASE_URL", { skip: true }, () => {});
} else {
  const testDatabaseName = decodeURIComponent(new URL(authTestDatabaseUrl).pathname.slice(1));
  if (!/test/i.test(testDatabaseName)) {
    throw new Error("AUTH_TEST_DATABASE_URL must point to a dedicated database with 'test' in its name.");
  }

  process.env.DATABASE_URL = authTestDatabaseUrl;
  const originalPasswordResetSecret = process.env.PASSWORD_RESET_TOKEN_SECRET;
  process.env.PASSWORD_RESET_TOKEN_SECRET = "c".repeat(64);

  const [{ prisma }, authService, passwordResetTokens, webSocketModule] = await Promise.all([
    import("../src/database/client.js"),
    import("../src/modules/auth/auth.service.js"),
    import("../src/modules/auth/password-reset-token.js"),
    import("../src/modules/messages/messages.websocket.js"),
  ]);
  const { signOut, resetPassword, deactivateAccount, deleteAccount } = authService;
  const { createPasswordResetToken, getPasswordResetTokenKey } = passwordResetTokens;
  const { attachMessagesWebSocket, closeMessagesWebSocket } = webSocketModule;

  after(async () => {
    await prisma.$disconnect();
    if (originalPasswordResetSecret === undefined) delete process.env.PASSWORD_RESET_TOKEN_SECRET;
    else process.env.PASSWORD_RESET_TOKEN_SECRET = originalPasswordResetSecret;
  });

  test("logout, password reset, deactivation, deletion, and expiry close active sockets", async () => {
    const emails: string[] = [];
    const sockets: WebSocket[] = [];
    const server = createServer();
    attachMessagesWebSocket(server);
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const url = `ws://127.0.0.1:${address.port}/api/chat/ws`;

    async function createUser(label: string) {
      const email = `ws-session-${label}-${randomUUID()}@example.test`;
      emails.push(email);
      return prisma.user.create({
        data: {
          email,
          password: "existing-password-hash",
          emailVerified: true,
        },
        select: { id: true, password: true },
      });
    }

    async function connect(userId: string, expiresAt = new Date(Date.now() + 60_000)) {
      const token = randomBytes(32).toString("base64url");
      await prisma.session.create({
        data: {
          userId,
          token: createHash("sha256").update(token).digest("hex"),
          expiresAt,
        },
      });

      const socket = new WebSocket(url, { headers: { Cookie: `sid=${token}` } });
      sockets.push(socket);
      await once(socket, "open");
      return { socket, token };
    }

    async function assertDisconnected(socket: WebSocket, revoke: () => Promise<void>): Promise<void> {
      const closed = new Promise<number>((resolve, reject) => {
        const timer = setTimeout(() => {
          socket.off("close", onClose);
          socket.off("error", onError);
          reject(new Error("WebSocket was not disconnected after session invalidation."));
        }, 5000);
        const onClose = (code: number) => {
          clearTimeout(timer);
          socket.off("error", onError);
          resolve(code);
        };
        const onError = (error: Error) => {
          clearTimeout(timer);
          socket.off("close", onClose);
          reject(error);
        };
        socket.once("close", onClose);
        socket.once("error", onError);
      });

      await revoke();
      assert.equal(await closed, 4001);
    }

    try {
      const logoutUser = await createUser("logout");
      const logout = await connect(logoutUser.id);
      await assertDisconnected(logout.socket, async () => signOut(logout.token));

      const resetUser = await createUser("reset");
      const reset = await connect(resetUser.id);
      const resetToken = createPasswordResetToken(
        resetUser.id,
        resetUser.password,
        getPasswordResetTokenKey(),
      ).token;
      await assertDisconnected(reset.socket, async () => {
        await resetPassword({ token: resetToken, newPassword: "NewPassword123" });
      });

      const deactivationUser = await createUser("deactivate");
      const deactivation = await connect(deactivationUser.id);
      await assertDisconnected(deactivation.socket, async () => {
        assert.equal(await deactivateAccount(deactivationUser.id), true);
      });

      const deletionUser = await createUser("delete");
      const deletion = await connect(deletionUser.id);
      await assertDisconnected(deletion.socket, async () => {
        assert.equal(await deleteAccount(deletionUser.id), true);
      });

      const expiringUser = await createUser("expire");
      const expiring = await connect(expiringUser.id, new Date(Date.now() + 1500));
      await assertDisconnected(expiring.socket, async () => {});
    } finally {
      await closeMessagesWebSocket();
      await new Promise<void>((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
      });
      await prisma.user.deleteMany({ where: { email: { in: emails } } });
    }
  });
}
