import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  const auth = await requireAuth(["OWNER", "KITCHEN", "WAITER", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const alerts = await prisma.waiterAlert.findMany({
    where: { restaurantId: auth.restaurantId },
    include: {
      table: { select: { id: true, tableNumber: true, label: true } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 60,
  });

  return NextResponse.json({ alerts });
}
