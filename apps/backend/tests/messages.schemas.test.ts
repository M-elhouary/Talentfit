import assert from "node:assert/strict";
import test from "node:test";
import {
  parseEmptyMutationBody,
  parseSendMessageBody,
  parseStartConversationBody,
} from "../src/modules/messages/messages.schemas.js";

test("start-conversation input validates and normalizes UUIDs", () => {
  assert.deepEqual(parseStartConversationBody({
    participantId: "A1B2C3D4-E5F6-4789-ABCD-0123456789AB",
  }), {
    success: true,
    data: { participantId: "a1b2c3d4-e5f6-4789-abcd-0123456789ab" },
  });
  assert.equal(parseStartConversationBody({ participantId: "invalid" }).success, false);
  assert.equal(parseStartConversationBody({ participantId: "a1b2c3d4-e5f6-4789-abcd-0123456789ab", extra: true }).success, false);
});

test("message input trims text and enforces non-empty and maximum length", () => {
  assert.deepEqual(parseSendMessageBody({ body: "  hello  " }), {
    success: true,
    data: { body: "hello" },
  });
  assert.equal(parseSendMessageBody({ body: " \n " }).success, false);
  assert.equal(parseSendMessageBody({ body: "x".repeat(4001) }).success, false);
  assert.equal(parseSendMessageBody({ body: "x".repeat(4000) }).success, true);
});

test("read mutations accept only an absent or empty JSON body", () => {
  assert.equal(parseEmptyMutationBody(undefined).success, true);
  assert.equal(parseEmptyMutationBody({}).success, true);
  assert.equal(parseEmptyMutationBody({ extra: true }).success, false);
});
