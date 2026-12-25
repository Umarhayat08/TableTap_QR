import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { sseBus } from "@/lib/sse";

const dishSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().min(1).max(80),
  description: z.string().max(300).optional(),
  price: z.number().int().min(0),
  imageUrl: z.string().optional().nullable(),
  isAvailable: z.boolean().default(true),
  isVeg: z.boolean().default(false),
  prepTimeMins: z.number().int().min(1).max(120).default(15),
});

export async function GET() {
  const auth = await requireAuth(["OWNER", "KITCHEN", "WAITER", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const dishes = await prisma.dish.findMany({
    where: { restaurantId: auth.restaurantId },
    include: { category: { select: { id: true, name: true } } },
    orderBy: [{ category: { sortOrder: "asc" } }, { name: "asc" }],
  });

  return NextResponse.json({ dishes });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(["OWNER", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const body = await req.json();
  const parsed = dishSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid dish data" },
      { status: 400 }
    );
  }

  // Verify category belongs to this restaurant
  const category = await prisma.category.findFirst({
    where: { id: parsed.data.categoryId, restaurantId: auth.restaurantId },
  });
  if (!category) {
    return NextResponse.json({ error: "Category not found" }, { status: 404 });
  }

  const dish = await prisma.dish.create({
    data: {
      restaurantId: auth.restaurantId,
      categoryId: parsed.data.categoryId,
      name: parsed.data.name.trim(),
      description: parsed.data.description?.trim() || null,
      price: parsed.data.price,
      imageUrl: parsed.data.imageUrl || null,
      isAvailable: parsed.data.isAvailable,
      isVeg: parsed.data.isVeg,
      prepTimeMins: parsed.data.prepTimeMins,
    },
    include: { category: { select: { id: true, name: true } } },
  });

  sseBus.publish({
    type: "menu.updated",
    restaurantId: auth.restaurantId,
    payload: { dishId: dish.id },
  });

  return NextResponse.json({ dish }, { status: 201 });
}
