import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { DFSClient, AdapterNotFoundError, AdapterStateError } from "../src/index.js";

class FakeAdapter extends EventEmitter {
  async start() { this.started = true; }
  async stop() { this.stopped = true; }
  async sendMessage(to, message) { return { to, message, sent: true }; }
}

test("registers, starts, sends, and stops an adapter", async () => {
  const client = new DFSClient();
  client.registerAdapter("fake", new FakeAdapter());
  await client.startAdapter("fake");
  assert.equal(client.getAdapterState("fake"), "ready");
  assert.deepEqual(await client.sendMessage("fake", "user-1", "hello"), {
    to: "user-1", message: "hello", sent: true
  });
  await client.stopAdapter("fake");
  assert.equal(client.getAdapterState("fake"), "stopped");
});

test("forwards adapter events with adapter identity", () => {
  const client = new DFSClient();
  const adapter = new FakeAdapter();
  client.registerAdapter("fake", adapter);
  const seen = [];
  client.on("message", (event) => seen.push(event));
  adapter.emit("message", { text: "hello" });
  assert.deepEqual(seen, [{ adapter: "fake", data: { text: "hello" } }]);
});

test("rejects missing adapters and sending before start", async () => {
  const client = new DFSClient();
  assert.throws(() => client.getAdapter("missing"), AdapterNotFoundError);
  client.registerAdapter("fake", new FakeAdapter());
  await assert.rejects(client.sendMessage("fake", "user-1", "hello"), AdapterStateError);
});
