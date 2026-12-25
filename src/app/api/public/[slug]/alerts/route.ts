import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sseBus } from "@/lib/sse";

const alertSchema = z.object({
  tableNumber: z.number().int().positive(),
  type: z.enum(["CALL_WAITER", "REQUEST_BILL"]),
  message: z.string().max(250).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  try {
    const body = await req.json();
    const parsed = alertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid alert request" }, { status: 400 });
    }

    const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
    }

    const table = await prisma.table.findUnique({
      where: {
        restaurantId_tableNumber: {
          restaurantId: restaurant.id,
          tableNumber: parsed.data.tableNumber,
        },
      },
    });
    if (!table) {
      return NextResponse.json({ error: "Table not found" }, { status: 404 });
    }

    const session = await prisma.tableSession.findFirst({
      where: {
        restaurantId: restaurant.id,
        tableId: table.id,
        isActive: true,
      },
      orderBy: { startedAt: "desc" },
    });

    const alert = await prisma.waiterAlert.create({
      data: {
        restaurantId: restaurant.id,
        tableId: table.id,
        sessionId: session?.id ?? null,
        type: parsed.data.type,
        status: "PENDING",
        message: parsed.data.message?.trim() || null,
      },
      include: { table: true },
    });

    sseBus.publish({
      type: "alert.created",
      restaurantId: restaurant.id,
      tableId: table.id,
      payload: alert,
    });

    return NextResponse.json({ alert }, { status: 201 });
  } catch (err) {
    console.error("[Public Alert]", err);
    return NextResponse.json({ error: "Failed to send alert" }, { status: 500 });
  }
}
