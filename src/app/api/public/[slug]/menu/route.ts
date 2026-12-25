import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const { searchParams } = new URL(req.url);
  const tableNumberParam = searchParams.get("table");

  const restaurant = await prisma.restaurant.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
      currency: true,
      address: true,
      phone: true,
      paymentQrUrl: true,
      paymentDetails: true,
    },
  });

  if (!restaurant) {
    return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
  }

  const categories = await prisma.category.findMany({
    where: { restaurantId: restaurant.id, isActive: true },
    orderBy: { sortOrder: "asc" },
    include: {
      dishes: {
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      },
    },
  });

  let table = null;
  let activeOrders: unknown[] = [];
  let activeAlerts: unknown[] = [];

  if (tableNumberParam) {
    const tableNum = parseInt(tableNumberParam, 10);
    if (!Number.isNaN(tableNum)) {
      table = await prisma.table.findUnique({
        where: {
          restaurantId_tableNumber: {
            restaurantId: restaurant.id,
            tableNumber: tableNum,
          },
        },
      });

      if (table) {
        const session = await prisma.tableSession.findFirst({
          where: {
            restaurantId: restaurant.id,
            tableId: table.id,
            isActive: true,
          },
          orderBy: { startedAt: "desc" },
        });

        if (session) {
          activeOrders = await prisma.order.findMany({
            where: {
              restaurantId: restaurant.id,
              sessionId: session.id,
              status: { not: "CANCELLED" },
            },
            include: { items: true },
            orderBy: { createdAt: "desc" },
          });

          activeAlerts = await prisma.waiterAlert.findMany({
            where: {
              restaurantId: restaurant.id,
              tableId: table.id,
              status: { in: ["PENDING", "ACKNOWLEDGED"] },
            },
            orderBy: { createdAt: "desc" },
          });
        }
      }
    }
  }

  return NextResponse.json({
    restaurant,
    categories,
    table,
    activeOrders,
    activeAlerts,
  });
}
