import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const feedbackSchema = z.object({
  orderId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(500).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  try {
    const body = await req.json();
    const parsed = feedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid feedback" }, { status: 400 });
    }

    const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
    }

    const order = await prisma.order.findFirst({
      where: {
        id: parsed.data.orderId,
        restaurantId: restaurant.id,
      },
    });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const feedback = await prisma.feedback.upsert({
      where: { orderId: order.id },
      update: {
        rating: parsed.data.rating,
        comment: parsed.data.comment?.trim() || null,
      },
      create: {
        restaurantId: restaurant.id,
        orderId: order.id,
        rating: parsed.data.rating,
        comment: parsed.data.comment?.trim() || null,
      },
    });

    return NextResponse.json({ feedback }, { status: 201 });
  } catch (err) {
    console.error("[Public Feedback]", err);
    return NextResponse.json(
      { error: "Failed to save feedback" },
      { status: 500 }
    );
  }
}
