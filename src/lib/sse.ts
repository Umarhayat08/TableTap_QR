import { EventEmitter } from "events";

export type SSEEventType =
  | "order.created"
  | "order.updated"
  | "alert.created"
  | "alert.updated"
  | "menu.updated";

export interface SSEMessage {
  type: SSEEventType;
  restaurantId: string;
  tableId?: string;
  orderId?: string;
  payload: unknown;
  timestamp: string;
}

class SSEBus extends EventEmitter {
  publish(event: Omit<SSEMessage, "timestamp">) {
    const message: SSEMessage = {
      ...event,
      timestamp: new Date().toISOString(),
    };
    this.emit(`restaurant:${event.restaurantId}`, message);
  }

  subscribe(restaurantId: string, handler: (msg: SSEMessage) => void) {
    const channel = `restaurant:${restaurantId}`;
    this.on(channel, handler);
    return () => {
      this.off(channel, handler);
    };
  }
}

const globalForSSE = globalThis as unknown as {
  sseBus: SSEBus | undefined;
};

export const sseBus = globalForSSE.sseBus ?? new SSEBus();
sseBus.setMaxListeners(200);

if (process.env.NODE_ENV !== "production") {
  globalForSSE.sseBus = sseBus;
}
