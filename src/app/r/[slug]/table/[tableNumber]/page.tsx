import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import GuestMenuClient from "@/components/GuestMenuClient";

export const dynamic = "force-dynamic";

export default async function GuestTablePage({
  params,
}: {
  params: Promise<{ slug: string; tableNumber: string }>;
}) {
  const { slug, tableNumber } = await params;
  const tableNum = parseInt(tableNumber, 10);
  if (Number.isNaN(tableNum)) notFound();

  const restaurant = await prisma.restaurant.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
      currency: true,
      paymentQrUrl: true,
      paymentDetails: true,
    },
  });
  if (!restaurant) notFound();

  const table = await prisma.table.findUnique({
    where: {
      restaurantId_tableNumber: {
        restaurantId: restaurant.id,
        tableNumber: tableNum,
      },
    },
  });
  if (!table || !table.isActive) notFound();

  const categories = await prisma.category.findMany({
    where: { restaurantId: restaurant.id, isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      dishes: {
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      },
    },
  });

  const activeSession = await prisma.tableSession.findFirst({
    where: {
      restaurantId: restaurant.id,
      tableId: table.id,
      isActive: true,
    },
    orderBy: { startedAt: "desc" },
  });

  const activeOrders = activeSession
    ? await prisma.order.findMany({
        where: {
          restaurantId: restaurant.id,
          sessionId: activeSession.id,
          status: { not: "CANCELLED" },
        },
        include: { items: true },
        orderBy: { createdAt: "desc" },
      })
    : [];

  return (
    <GuestMenuClient
      restaurant={restaurant}
      table={{ id: table.id, tableNumber: table.tableNumber, label: table.label }}
      initialCategories={categories}
      initialOrders={JSON.parse(JSON.stringify(activeOrders))}
    />
  );
}
