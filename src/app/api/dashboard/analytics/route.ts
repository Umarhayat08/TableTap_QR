import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const auth = await requireAuth(["OWNER", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const exportFormat = searchParams.get("export");

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [restaurant, todayOrders, monthOrders, openSessions, feedbacks] =
    await Promise.all([
      prisma.restaurant.findUnique({
        where: { id: auth.restaurantId },
        select: { name: true, currency: true },
      }),
      prisma.order.findMany({
        where: {
          restaurantId: auth.restaurantId,
          createdAt: { gte: startOfDay },
          status: { not: "CANCELLED" },
        },
        include: { items: true },
      }),
      prisma.order.findMany({
        where: {
          restaurantId: auth.restaurantId,
          createdAt: { gte: startOfMonth },
          status: { not: "CANCELLED" },
        },
        include: {
          items: true,
          table: { select: { tableNumber: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.tableSession.count({
        where: { restaurantId: auth.restaurantId, isActive: true },
      }),
      prisma.feedback.findMany({
        where: { restaurantId: auth.restaurantId },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

  if (exportFormat === "csv") {
    const header = "Order#,Date,Table,Status,Payment,Total\n";
    const rows = monthOrders
      .map(
        (o) =>
          `${o.orderNumber},"${o.createdAt.toISOString()}",${o.table.tableNumber},${o.status},${o.paymentStatus},${o.totalAmount}`
      )
      .join("\n");

    return new NextResponse(header + rows, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="monthly-summary-${now.getFullYear()}-${now.getMonth() + 1}.csv"`,
      },
    });
  }

  const todaySales = todayOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const monthSales = monthOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  // Top 5 dishes (month)
  const dishCounts = new Map<string, { name: string; qty: number; revenue: number }>();
  for (const order of monthOrders) {
    for (const item of order.items) {
      const prev = dishCounts.get(item.dishName) || {
        name: item.dishName,
        qty: 0,
        revenue: 0,
      };
      prev.qty += item.quantity;
      prev.revenue += item.quantity * item.unitPrice;
      dishCounts.set(item.dishName, prev);
    }
  }
  const topDishes = Array.from(dishCounts.values())
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);

  // Busiest hours (0..23)
  const hourly = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    orders: 0,
    sales: 0,
  }));
  for (const order of monthOrders) {
    const h = new Date(order.createdAt).getHours();
    hourly[h].orders += 1;
    hourly[h].sales += order.totalAmount;
  }

  const avgRating =
    feedbacks.length > 0
      ? Number(
          (
            feedbacks.reduce((s, f) => s + f.rating, 0) / feedbacks.length
          ).toFixed(1)
        )
      : null;

  return NextResponse.json({
    currency: restaurant?.currency || "PKR",
    restaurantName: restaurant?.name || "",
    todaySales,
    todayOrderCount: todayOrders.length,
    openTables: openSessions,
    monthSales,
    monthOrderCount: monthOrders.length,
    topDishes,
    hourly,
    avgRating,
    recentFeedbacks: feedbacks,
  });
}
