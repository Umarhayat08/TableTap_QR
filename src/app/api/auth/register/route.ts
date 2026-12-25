import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { signSessionToken, setSessionCookie } from "@/lib/auth";

const registerSchema = z.object({
  restaurantName: z.string().min(2).max(80),
  slug: z
    .string()
    .min(2)
    .max(50)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, numbers, and hyphens"),
  currency: z.string().min(2).max(5).default("PKR"),
  ownerName: z.string().min(2).max(60),
  email: z.string().email(),
  password: z.string().min(6),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json(
        { error: "Email is already registered" },
        { status: 409 }
      );
    }

    const existingSlug = await prisma.restaurant.findUnique({
      where: { slug: parsed.data.slug },
    });
    if (existingSlug) {
      return NextResponse.json(
        { error: "Restaurant slug is already taken" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);

    const result = await prisma.$transaction(async (tx) => {
      const restaurant = await tx.restaurant.create({
        data: {
          name: parsed.data.restaurantName.trim(),
          slug: parsed.data.slug.trim(),
          currency: parsed.data.currency,
          tables: {
            create: [
              { tableNumber: 1, label: "Table 1", capacity: 4 },
              { tableNumber: 2, label: "Table 2", capacity: 4 },
            ],
          },
          categories: {
            create: [{ name: "Main Menu", sortOrder: 1 }],
          },
        },
      });

      const user = await tx.user.create({
        data: {
          restaurantId: restaurant.id,
          email,
          name: parsed.data.ownerName.trim(),
          passwordHash,
          role: "OWNER",
        },
      });

      return { restaurant, user };
    });

    const token = await signSessionToken({
      userId: result.user.id,
      email: result.user.email,
      name: result.user.name,
      role: result.user.role,
      restaurantId: result.restaurant.id,
    });

    const res = NextResponse.json(
      {
        user: {
          id: result.user.id,
          email: result.user.email,
          name: result.user.name,
          role: result.user.role,
          restaurantId: result.restaurant.id,
        },
        restaurant: result.restaurant,
      },
      { status: 201 }
    );
    setSessionCookie(res, token);
    return res;
  } catch (err) {
    console.error("[Auth Register]", err);
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
