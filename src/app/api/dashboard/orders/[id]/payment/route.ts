import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { sseBus } from "@/lib/sse";

const paymentSchema = z.object({
  paymentStatus: z.enum(["UNPAID", "PAID_CASH", "PAID_CARD", "PAID_QR"]),
  closeSession: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["OWNER", "WAITER", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await req.json();
  const parsed = paymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payment status" }, { status: 400 });
  }

  const existing = await prisma.order.findFirst({
    where: { id, restaurantId: auth.restaurantId },
  });
  if (!existing) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const order = await prisma.order.update({
    where: { id },
    data: { paymentStatus: parsed.data.paymentStatus },
    include: {
      items: true,
      table: { select: { id: true, tableNumber: true, label: true } },
    },
  });

  if (parsed.data.closeSession && existing.sessionId) {
    await prisma.tableSession.update({
      where: { id: existing.sessionId },
      data: { isActive: false, closedAt: new Date() },
    });
  }

  sseBus.publish({
    type: "order.updated",
    restaurantId: auth.restaurantId,
    tableId: order.tableId,
    orderId: order.id,
    payload: order,
  });

  return NextResponse.json({ order });
}
