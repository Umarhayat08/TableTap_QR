import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { generateQrSvg, getTableMenuUrl } from "@/lib/qr";

const tableSchema = z.object({
  tableNumber: z.number().int().positive(),
  label: z.string().max(40).optional(),
  capacity: z.number().int().min(1).max(30).default(4),
});

export async function GET() {
  const auth = await requireAuth(["OWNER", "WAITER", "KITCHEN", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const restaurant = await prisma.restaurant.findUnique({
    where: { id: auth.restaurantId },
    select: { id: true, name: true, slug: true },
  });
  if (!restaurant) {
    return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
  }

  const tables = await prisma.table.findMany({
    where: { restaurantId: auth.restaurantId },
    orderBy: { tableNumber: "asc" },
    include: {
      sessions: {
        where: { isActive: true },
        select: { id: true, startedAt: true },
      },
    },
  });

  const tablesWithQr = await Promise.all(
    tables.map(async (t) => {
      const url = getTableMenuUrl(restaurant.slug, t.tableNumber);
      const qrSvg = await generateQrSvg(url);
      return { ...t, menuUrl: url, qrSvg };
    })
  );

  return NextResponse.json({ restaurant, tables: tablesWithQr });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(["OWNER", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const body = await req.json();
  const parsed = tableSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid table data" },
      { status: 400 }
    );
  }

  const existing = await prisma.table.findUnique({
    where: {
      restaurantId_tableNumber: {
        restaurantId: auth.restaurantId,
        tableNumber: parsed.data.tableNumber,
      },
    },
  });
  if (existing) {
    return NextResponse.json(
      { error: `Table ${parsed.data.tableNumber} already exists` },
      { status: 409 }
    );
  }

  const table = await prisma.table.create({
    data: {
      restaurantId: auth.restaurantId,
      tableNumber: parsed.data.tableNumber,
      label: parsed.data.label?.trim() || `Table ${parsed.data.tableNumber}`,
      capacity: parsed.data.capacity,
    },
  });

  return NextResponse.json({ table }, { status: 201 });
}
