import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

const updateTableSchema = z.object({
  label: z.string().max(40).optional(),
  capacity: z.number().int().min(1).max(30).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["OWNER", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await req.json();
  const parsed = updateTableSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update" }, { status: 400 });
  }

  const existing = await prisma.table.findFirst({
    where: { id, restaurantId: auth.restaurantId },
  });
  if (!existing) {
    return NextResponse.json({ error: "Table not found" }, { status: 404 });
  }

  const table = await prisma.table.update({
    where: { id },
    data: parsed.data,
  });

  return NextResponse.json({ table });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["OWNER", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  await prisma.table.deleteMany({
    where: { id, restaurantId: auth.restaurantId },
  });

  return NextResponse.json({ ok: true });
}
