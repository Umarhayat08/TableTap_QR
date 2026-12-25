import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

const settingsSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  currency: z.string().min(2).max(5).optional(),
  address: z.string().max(200).optional().nullable(),
  phone: z.string().max(30).optional().nullable(),
  logoUrl: z.string().optional().nullable(),
  paymentQrUrl: z.string().optional().nullable(),
  paymentDetails: z.string().max(500).optional().nullable(),
  whatsappEnabled: z.boolean().optional(),
  ownerWhatsappNumber: z.string().max(30).optional().nullable(),
  webhookNewOrderUrl: z.string().optional().nullable(),
  webhookClosingSummaryUrl: z.string().optional().nullable(),
  webhookFeedbackUrl: z.string().optional().nullable(),
});

export async function GET() {
  const auth = await requireAuth(["OWNER", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const restaurant = await prisma.restaurant.findUnique({
    where: { id: auth.restaurantId },
  });

  return NextResponse.json({ restaurant });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAuth(["OWNER", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const body = await req.json();
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid settings" },
      { status: 400 }
    );
  }

  const restaurant = await prisma.restaurant.update({
    where: { id: auth.restaurantId },
    data: parsed.data,
  });

  return NextResponse.json({ restaurant });
}
