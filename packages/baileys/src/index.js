import { EventEmitter } from "node:events";

export class BaileysAdapter extends EventEmitter {
  #socket;
  #ownsSocket;
  #bound = false;
  #handlers = {};

  constructor(socket, options = {}) {
    super();
    if (!socket || typeof socket !== "object") throw new TypeError("An existing Baileys socket is required.");
    if (!socket.ev || typeof socket.ev.on !== "function") {
      throw new TypeError("The supplied socket must expose socket.ev.on().");
    }
    this.#socket = socket;
    this.#ownsSocket = options.ownsSocket === true;
  }

  get socket() { return this.#socket; }

  async start() {
    if (this.#bound) return;
    this.#handlers.messages = (update) => {
      for (const message of update?.messages ?? []) {
        this.emit("message", {
          id: message.key?.id,
          from: message.key?.remoteJid,
          fromMe: Boolean(message.key?.fromMe),
          message: message.message,
          timestamp: message.messageTimestamp,
          raw: message
        });
      }
    };
    this.#handlers.connection = (update) => this.emit("connection", update);
    this.#handlers.credentials = () => this.emit("credentials:update");
    this.#socket.ev.on("messages.upsert", this.#handlers.messages);
    this.#socket.ev.on("connection.update", this.#handlers.connection);
    this.#socket.ev.on("creds.update", this.#handlers.credentials);
    this.#bound = true;
    this.emit("connection", { state: "adapter-ready" });
  }

  async sendMessage(recipient, content, options = {}) {
    if (typeof this.#socket.sendMessage !== "function") {
      throw new TypeError("The supplied socket does not implement sendMessage().");
    }
    return this.#socket.sendMessage(recipient, content, options);
  }

  async stop() {
    if (this.#bound) {
      this.#socket.ev.off?.("messages.upsert", this.#handlers.messages);
      this.#socket.ev.off?.("connection.update", this.#handlers.connection);
      this.#socket.ev.off?.("creds.update", this.#handlers.credentials);
      this.#bound = false;
    }
    if (this.#ownsSocket && typeof this.#socket.end === "function") this.#socket.end(undefined);
    this.emit("connection", { state: "adapter-stopped" });
  }
}
