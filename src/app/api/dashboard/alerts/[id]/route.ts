import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { sseBus } from "@/lib/sse";

const updateAlertSchema = z.object({
  status: z.enum(["PENDING", "ACKNOWLEDGED", "RESOLVED"]),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["OWNER", "KITCHEN", "WAITER", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await req.json();
  const parsed = updateAlertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid alert status" }, { status: 400 });
  }

  const existing = await prisma.waiterAlert.findFirst({
    where: { id, restaurantId: auth.restaurantId },
  });
  if (!existing) {
    return NextResponse.json({ error: "Alert not found" }, { status: 404 });
  }

  const alert = await prisma.waiterAlert.update({
    where: { id },
    data: {
      status: parsed.data.status,
      resolvedAt: parsed.data.status === "RESOLVED" ? new Date() : null,
    },
    include: {
      table: { select: { id: true, tableNumber: true, label: true } },
    },
  });

  sseBus.publish({
    type: "alert.updated",
    restaurantId: auth.restaurantId,
    tableId: alert.tableId,
    payload: alert,
  });

  return NextResponse.json({ alert });
}
