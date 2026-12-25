import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

const inventorySchema = z.object({
  name: z.string().min(1).max(80),
  sku: z.string().max(40).optional(),
  quantity: z.number().min(0),
  unit: z.string().min(1).max(20).default("kg"),
  minThreshold: z.number().min(0).default(5),
});

export async function GET() {
  const auth = await requireAuth(["OWNER", "KITCHEN", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const items = await prisma.inventoryItem.findMany({
    where: { restaurantId: auth.restaurantId },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(["OWNER", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const body = await req.json();
  const parsed = inventorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid inventory item" },
      { status: 400 }
    );
  }

  const item = await prisma.inventoryItem.create({
    data: {
      restaurantId: auth.restaurantId,
      name: parsed.data.name.trim(),
      sku: parsed.data.sku?.trim() || null,
      quantity: parsed.data.quantity,
      unit: parsed.data.unit.trim(),
      minThreshold: parsed.data.minThreshold,
    },
  });

  return NextResponse.json({ item }, { status: 201 });
}
