import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { sseBus } from "@/lib/sse";

const updateDishSchema = z.object({
  categoryId: z.string().min(1).optional(),
  name: z.string().min(1).max(80).optional(),
  description: z.string().max(300).optional().nullable(),
  price: z.number().int().min(0).optional(),
  imageUrl: z.string().optional().nullable(),
  isAvailable: z.boolean().optional(),
  isVeg: z.boolean().optional(),
  prepTimeMins: z.number().int().min(1).max(120).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["OWNER", "KITCHEN", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await req.json();
  const parsed = updateDishSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  const existing = await prisma.dish.findFirst({
    where: { id, restaurantId: auth.restaurantId },
  });
  if (!existing) {
    return NextResponse.json({ error: "Dish not found" }, { status: 404 });
  }

  const dish = await prisma.dish.update({
    where: { id },
    data: parsed.data,
    include: { category: { select: { id: true, name: true } } },
  });

  sseBus.publish({
    type: "menu.updated",
    restaurantId: auth.restaurantId,
    payload: { dishId: dish.id, isAvailable: dish.isAvailable },
  });

  return NextResponse.json({ dish });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["OWNER", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const deleted = await prisma.dish.deleteMany({
    where: { id, restaurantId: auth.restaurantId },
  });

  if (deleted.count === 0) {
    return NextResponse.json({ error: "Dish not found" }, { status: 404 });
  }

  sseBus.publish({
    type: "menu.updated",
    restaurantId: auth.restaurantId,
    payload: { dishId: id },
  });

  return NextResponse.json({ ok: true });
}
