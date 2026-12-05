import { EventEmitter } from "node:events";

export interface BaileysAdapterOptions {
  /** Close the underlying socket when stop() is called. Defaults to false. */
  ownsSocket?: boolean;
}

export class BaileysAdapter extends EventEmitter {
  constructor(socket: object, options?: BaileysAdapterOptions);
  readonly socket: object;
  start(): Promise<void>;
  sendMessage(recipient: string, content: unknown, options?: Record<string, unknown>): Promise<unknown>;
  stop(): Promise<void>;
}
