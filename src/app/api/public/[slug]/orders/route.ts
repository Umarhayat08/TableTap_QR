import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sseBus } from "@/lib/sse";
import { dispatchNewOrderAutomation } from "@/lib/whatsapp";

const placeOrderSchema = z.object({
  tableNumber: z.number().int().positive(),
  notes: z.string().max(400).optional(),
  guestPhone: z.string().max(30).optional(),
  whatsappOptIn: z.boolean().default(false),
  items: z
    .array(
      z.object({
        dishId: z.string().min(1),
        quantity: z.number().int().min(1).max(50),
        notes: z.string().max(200).optional(),
      })
    )
    .min(1, "Cart cannot be empty"),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  try {
    const body = await req.json();
    const parsed = placeOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid order payload" },
        { status: 400 }
      );
    }

    const restaurant = await prisma.restaurant.findUnique({
      where: { slug },
    });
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
    if (!table || !table.isActive) {
      return NextResponse.json({ error: "Table not found or inactive" }, { status: 404 });
    }

    const dishIds = parsed.data.items.map((i) => i.dishId);
    const dishes = await prisma.dish.findMany({
      where: {
        id: { in: dishIds },
        restaurantId: restaurant.id,
      },
    });

    const dishMap = new Map(dishes.map((d) => [d.id, d]));
    let totalAmount = 0;
    const orderItemsData: Array<{
      dishId: string;
      dishName: string;
      unitPrice: number;
      quantity: number;
      notes?: string;
    }> = [];

    for (const item of parsed.data.items) {
      const dish = dishMap.get(item.dishId);
      if (!dish) {
        return NextResponse.json(
          { error: `Dish not found: ${item.dishId}` },
          { status: 400 }
        );
      }
      if (!dish.isAvailable) {
        return NextResponse.json(
          { error: `"${dish.name}" is currently out of stock` },
          { status: 409 }
        );
      }
      totalAmount += dish.price * item.quantity;
      orderItemsData.push({
        dishId: dish.id,
        dishName: dish.name,
        unitPrice: dish.price,
        quantity: item.quantity,
        notes: item.notes,
      });
    }

    const order = await prisma.$transaction(async (tx) => {
      // Find or create an active TableSession so guests can add more items
      let session = await tx.tableSession.findFirst({
        where: {
          restaurantId: restaurant.id,
          tableId: table.id,
          isActive: true,
        },
        orderBy: { startedAt: "desc" },
      });

      if (!session) {
        session = await tx.tableSession.create({
          data: {
            restaurantId: restaurant.id,
            tableId: table.id,
            isActive: true,
          },
        });
      }

      const lastOrder = await tx.order.findFirst({
        where: { restaurantId: restaurant.id },
        orderBy: { orderNumber: "desc" },
        select: { orderNumber: true },
      });
      const nextOrderNumber = (lastOrder?.orderNumber ?? 100) + 1;

      return tx.order.create({
        data: {
          restaurantId: restaurant.id,
          tableId: table.id,
          sessionId: session.id,
          orderNumber: nextOrderNumber,
          status: "NEW",
          paymentStatus: "UNPAID",
          totalAmount,
          notes: parsed.data.notes?.trim() || null,
          guestPhone: parsed.data.guestPhone?.trim() || null,
          whatsappOptIn: parsed.data.whatsappOptIn,
          items: {
            create: orderItemsData,
          },
        },
        include: {
          items: true,
          table: true,
        },
      });
    });

    sseBus.publish({
      type: "order.created",
      restaurantId: restaurant.id,
      tableId: table.id,
      orderId: order.id,
      payload: order,
    });

    void dispatchNewOrderAutomation(restaurant, {
      restaurantName: restaurant.name,
      restaurantSlug: restaurant.slug,
      tableNumber: table.tableNumber,
      orderNumber: order.orderNumber,
      items: order.items.map((i) => ({
        name: i.dishName,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
      })),
      total: order.totalAmount,
      currency: restaurant.currency,
      notes: order.notes,
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    console.error("[Public Place Order]", err);
    return NextResponse.json(
      { error: "Failed to place order" },
      { status: 500 }
    );
  }
}
