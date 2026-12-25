import { NextRequest } from "next/server";
import { sseBus, type SSEMessage } from "@/lib/sse";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  let restaurantId = searchParams.get("restaurantId");
  const tableId = searchParams.get("tableId");

  // For dashboard streams, prefer authenticated session restaurantId
  if (!restaurantId) {
    const session = await getSession();
    restaurantId = session?.restaurantId ?? null;
  }

  if (!restaurantId) {
    return new Response("Missing restaurantId", { status: 400 });
  }

  const encoder = new TextEncoder();
  let cleanup: (() => void) | null = null;

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        );
      };

      send("connected", { restaurantId, tableId, ts: Date.now() });

      const unsubscribe = sseBus.subscribe(restaurantId!, (msg: SSEMessage) => {
        // If guest subscribed to a specific table, filter table-scoped events
        if (
          tableId &&
          msg.tableId &&
          msg.tableId !== tableId &&
          msg.type !== "menu.updated"
        ) {
          return;
        }
        send(msg.type, msg);
      });

      const keepAlive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": ping\n\n"));
        } catch {
          clearInterval(keepAlive);
        }
      }, 20000);

      cleanup = () => {
        clearInterval(keepAlive);
        unsubscribe();
      };
    },
    cancel() {
      if (cleanup) cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
