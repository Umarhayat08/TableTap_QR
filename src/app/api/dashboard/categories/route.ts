import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { sseBus } from "@/lib/sse";

const categorySchema = z.object({
  name: z.string().min(1).max(60),
  description: z.string().max(200).optional(),
  sortOrder: z.number().int().default(0),
});

export async function GET() {
  const auth = await requireAuth(["OWNER", "KITCHEN", "WAITER", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const categories = await prisma.category.findMany({
    where: { restaurantId: auth.restaurantId },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      dishes: {
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      },
    },
  });

  return NextResponse.json({ categories });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(["OWNER", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const body = await req.json();
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid category" },
      { status: 400 }
    );
  }

  const category = await prisma.category.create({
    data: {
      restaurantId: auth.restaurantId,
      name: parsed.data.name.trim(),
      description: parsed.data.description?.trim() || null,
      sortOrder: parsed.data.sortOrder,
    },
  });

  sseBus.publish({
    type: "menu.updated",
    restaurantId: auth.restaurantId,
    payload: { categoryId: category.id },
  });

  return NextResponse.json({ category }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAuth(["OWNER", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing category id" }, { status: 400 });
  }

  await prisma.category.deleteMany({
    where: { id, restaurantId: auth.restaurantId },
  });

  sseBus.publish({
    type: "menu.updated",
    restaurantId: auth.restaurantId,
    payload: { categoryId: id },
  });

  return NextResponse.json({ ok: true });
}
