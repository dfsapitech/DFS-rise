import { EventEmitter } from "node:events";

export interface DFSAdapter {
  start?(context?: Record<string, unknown>): void | Promise<void>;
  stop?(options?: Record<string, unknown>): void | Promise<void>;
  sendMessage?(recipient: string, message: unknown, options?: Record<string, unknown>): unknown | Promise<unknown>;
  on?(event: string, listener: (...args: any[]) => void): this;
  off?(event: string, listener: (...args: any[]) => void): this;
}

export class DFSCoreError extends Error { code: string; }
export class AdapterError extends DFSCoreError {}
export class AdapterNotFoundError extends AdapterError {}
export class AdapterStateError extends AdapterError {}

export class DFSClient extends EventEmitter {
  readonly adapters: Array<{ name: string; state: string }>;
  registerAdapter(name: string, adapter: DFSAdapter): this;
  getAdapter(name: string): DFSAdapter;
  getAdapterState(name: string): string;
  startAdapter(name: string, context?: Record<string, unknown>): Promise<this>;
  startAll(context?: Record<string, unknown>): Promise<this>;
  stopAdapter(name: string, options?: Record<string, unknown>): Promise<this>;
  stopAll(options?: Record<string, unknown>): Promise<this>;
  sendMessage(adapterName: string, recipient: string, message: unknown, options?: Record<string, unknown>): Promise<unknown>;
  unregisterAdapter(name: string): this;
}
