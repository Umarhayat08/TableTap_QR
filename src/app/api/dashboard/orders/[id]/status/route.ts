import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { sseBus } from "@/lib/sse";
import { dispatchFeedbackAutomation } from "@/lib/whatsapp";

const statusSchema = z.object({
  status: z.enum(["NEW", "PREPARING", "READY", "SERVED", "CANCELLED"]),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["OWNER", "KITCHEN", "WAITER", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await req.json();
  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const existing = await prisma.order.findFirst({
    where: { id, restaurantId: auth.restaurantId },
    include: { restaurant: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const order = await prisma.order.update({
    where: { id },
    data: { status: parsed.data.status },
    include: {
      items: true,
      table: { select: { id: true, tableNumber: true, label: true } },
    },
  });

  sseBus.publish({
    type: "order.updated",
    restaurantId: auth.restaurantId,
    tableId: order.tableId,
    orderId: order.id,
    payload: order,
  });

  // Trigger post-meal feedback ONLY if SERVED, opted-in, phone provided, and not already sent
  if (
    parsed.data.status === "SERVED" &&
    existing.whatsappOptIn &&
    existing.guestPhone &&
    !existing.feedbackSentAt
  ) {
    await prisma.order.update({
      where: { id },
      data: { feedbackSentAt: new Date() },
    });
    void dispatchFeedbackAutomation(existing.restaurant, {
      orderId: existing.id,
      orderNumber: existing.orderNumber,
      guestPhone: existing.guestPhone,
      whatsappOptIn: existing.whatsappOptIn,
    });
  }

  return NextResponse.json({ order });
}
