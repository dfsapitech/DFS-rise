import { EventEmitter } from "node:events";
import { AdapterNotFoundError, AdapterStateError } from "./errors.js";

export { DFSCoreError, AdapterError, AdapterNotFoundError, AdapterStateError } from "./errors.js";

export class DFSClient extends EventEmitter {
  #adapters = new Map();

  get adapters() {
    return [...this.#adapters].map(([name, entry]) => ({ name, state: entry.state }));
  }

  registerAdapter(name, adapter) {
    if (typeof name !== "string" || !name.trim()) throw new TypeError("Adapter name must be non-empty.");
    if (!adapter || typeof adapter !== "object") throw new TypeError("Adapter must be an object.");
    if (this.#adapters.has(name)) throw new Error(`Adapter "${name}" is already registered.`);

    const entry = { adapter, state: "registered", listeners: [] };
    this.#adapters.set(name, entry);

    if (typeof adapter.on === "function") {
      for (const eventName of ["message", "connection", "error"]) {
        const listener = (...args) => this.emit(eventName, {
          adapter: name,
          data: args.length <= 1 ? args[0] : args
        });
        adapter.on(eventName, listener);
        entry.listeners.push([eventName, listener]);
      }
    }
    this.emit("adapter:registered", { adapter: name });
    return this;
  }

  getAdapter(name) {
    const entry = this.#adapters.get(name);
    if (!entry) throw new AdapterNotFoundError(name);
    return entry.adapter;
  }

  getAdapterState(name) {
    const entry = this.#adapters.get(name);
    if (!entry) throw new AdapterNotFoundError(name);
    return entry.state;
  }

  async startAdapter(name, context = {}) {
    const entry = this.#adapters.get(name);
    if (!entry) throw new AdapterNotFoundError(name);
    if (entry.state === "ready") return this;
    if (entry.state === "starting" || entry.state === "stopping") throw new AdapterStateError(name, entry.state);

    entry.state = "starting";
    this.emit("adapter:state", { adapter: name, state: entry.state });
    try {
      await entry.adapter.start?.(context);
      entry.state = "ready";
      this.emit("adapter:state", { adapter: name, state: entry.state });
      return this;
    } catch (error) {
      entry.state = "error";
      this.emit("adapter:state", { adapter: name, state: entry.state, error });
      throw error;
    }
  }

  async startAll(context = {}) {
    for (const name of this.#adapters.keys()) await this.startAdapter(name, context);
    return this;
  }

  async stopAdapter(name, options = {}) {
    const entry = this.#adapters.get(name);
    if (!entry) throw new AdapterNotFoundError(name);
    if (entry.state === "registered" || entry.state === "stopped") {
      entry.state = "stopped";
      return this;
    }
    if (entry.state === "starting" || entry.state === "stopping") throw new AdapterStateError(name, entry.state);

    entry.state = "stopping";
    this.emit("adapter:state", { adapter: name, state: entry.state });
    try {
      await entry.adapter.stop?.(options);
      entry.state = "stopped";
      this.emit("adapter:state", { adapter: name, state: entry.state });
      return this;
    } catch (error) {
      entry.state = "error";
      this.emit("adapter:state", { adapter: name, state: entry.state, error });
      throw error;
    }
  }

  async stopAll(options = {}) {
    for (const name of [...this.#adapters.keys()].reverse()) await this.stopAdapter(name, options);
    return this;
  }

  async sendMessage(adapterName, recipient, message, options = {}) {
    const entry = this.#adapters.get(adapterName);
    if (!entry) throw new AdapterNotFoundError(adapterName);
    if (entry.state !== "ready") throw new AdapterStateError(adapterName, entry.state);
    if (typeof entry.adapter.sendMessage !== "function") {
      throw new TypeError(`Adapter "${adapterName}" does not implement sendMessage().`);
    }
    return entry.adapter.sendMessage(recipient, message, options);
  }

  unregisterAdapter(name) {
    const entry = this.#adapters.get(name);
    if (!entry) throw new AdapterNotFoundError(name);
    for (const [eventName, listener] of entry.listeners) {
      entry.adapter.off?.(eventName, listener);
      if (!entry.adapter.off) entry.adapter.removeListener?.(eventName, listener);
    }
    this.#adapters.delete(name);
    this.emit("adapter:unregistered", { adapter: name });
    return this;
  }
}
