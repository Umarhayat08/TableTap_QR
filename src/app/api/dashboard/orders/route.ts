import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const auth = await requireAuth(["OWNER", "KITCHEN", "WAITER", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const scope = searchParams.get("scope"); // "kitchen" | "all"

  const where =
    scope === "kitchen"
      ? {
          restaurantId: auth.restaurantId,
          status: { in: ["NEW", "PREPARING", "READY"] as ("NEW" | "PREPARING" | "READY")[] },
        }
      : { restaurantId: auth.restaurantId };

  const orders = await prisma.order.findMany({
    where,
    include: {
      items: true,
      table: { select: { id: true, tableNumber: true, label: true } },
      feedback: { select: { rating: true, comment: true } },
    },
    orderBy: { createdAt: scope === "kitchen" ? "asc" : "desc" },
    take: scope === "kitchen" ? 100 : 150,
  });

  return NextResponse.json({ orders });
}
