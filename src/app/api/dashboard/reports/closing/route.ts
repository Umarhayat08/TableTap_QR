import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { dispatchClosingSummaryAutomation } from "@/lib/whatsapp";

export async function POST() {
  const auth = await requireAuth(["OWNER", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const restaurant = await prisma.restaurant.findUnique({
    where: { id: auth.restaurantId },
  });
  if (!restaurant) {
    return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
  }

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const todayOrders = await prisma.order.findMany({
    where: {
      restaurantId: restaurant.id,
      createdAt: { gte: startOfDay },
      status: { not: "CANCELLED" },
    },
    include: { items: true },
  });

  const totalSales = todayOrders.reduce((s, o) => s + o.totalAmount, 0);
  const dishMap = new Map<string, number>();
  for (const order of todayOrders) {
    for (const item of order.items) {
      dishMap.set(item.dishName, (dishMap.get(item.dishName) || 0) + item.quantity);
    }
  }
  const topDish =
    Array.from(dishMap.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

  const result = await dispatchClosingSummaryAutomation(restaurant, {
    restaurantName: restaurant.name,
    restaurantSlug: restaurant.slug,
    date: startOfDay.toISOString().slice(0, 10),
    totalOrders: todayOrders.length,
    totalSales,
    currency: restaurant.currency,
    topDish,
  });

  return NextResponse.json(result);
}
