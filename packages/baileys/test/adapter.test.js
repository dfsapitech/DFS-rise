import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { BaileysAdapter } from "../src/index.js";

function makeSocket() {
  const ev = new EventEmitter();
  const sent = [];
  return {
    ev, sent, ended: false,
    async sendMessage(to, content, options) {
      const result = { to, content, options };
      sent.push(result);
      return result;
    },
    end() { this.ended = true; }
  };
}

test("normalizes messages and forwards connection updates", async () => {
  const socket = makeSocket();
  const adapter = new BaileysAdapter(socket);
  const messages = [];
  const connections = [];
  adapter.on("message", (message) => messages.push(message));
  adapter.on("connection", (update) => connections.push(update));
  await adapter.start();
  socket.ev.emit("messages.upsert", {
    messages: [{ key: { id: "m1", remoteJid: "123@s.whatsapp.net" }, message: { conversation: "Hi" } }]
  });
  socket.ev.emit("connection.update", { connection: "open" });
  assert.equal(messages[0].id, "m1");
  assert.equal(messages[0].from, "123@s.whatsapp.net");
  assert.deepEqual(connections.at(-1), { connection: "open" });
  await adapter.stop();
  assert.equal(socket.ended, false);
});

test("sends through supplied socket and closes only when ownership is explicit", async () => {
  const socket = makeSocket();
  const adapter = new BaileysAdapter(socket, { ownsSocket: true });
  await adapter.start();
  await adapter.sendMessage("123@s.whatsapp.net", { text: "hello" });
  assert.equal(socket.sent.length, 1);
  await adapter.stop();
  assert.equal(socket.ended, true);
});
