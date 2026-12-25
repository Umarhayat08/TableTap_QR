import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Chai & Karahi House demo data...");

  // Clear existing demo restaurant if re-seeding
  await prisma.restaurant.deleteMany({
    where: { slug: "chai-karahi-house" },
  });

  const restaurant = await prisma.restaurant.create({
    data: {
      name: "Chai & Karahi House",
      slug: "chai-karahi-house",
      currency: "PKR",
      address: "MM Alam Road, Gulberg III, Lahore",
      phone: "+92 300 1234567",
      paymentDetails:
        "Raast IBAN: PK36MEZN0002110104567890\nJazzCash / Easypaisa: 0300-1234567 (Chai & Karahi House)",
      whatsappEnabled: false,
      ownerWhatsappNumber: "923001234567",
    },
  });

  // Users (Owner, Kitchen, Waiter, Super Admin)
  const demoPassHash = await bcrypt.hash("demo1234", 10);
  const adminPassHash = await bcrypt.hash("admin1234", 10);

  await prisma.user.upsert({
    where: { email: "admin@tabletap.pk" },
    update: {},
    create: {
      email: "admin@tabletap.pk",
      name: "Platform Super Admin",
      passwordHash: adminPassHash,
      role: "SUPER_ADMIN",
      restaurantId: null,
    },
  });

  await prisma.user.createMany({
    data: [
      {
        restaurantId: restaurant.id,
        email: "owner@chaikarahi.pk",
        name: "Bilal Ahmed (Owner)",
        passwordHash: demoPassHash,
        role: "OWNER",
      },
      {
        restaurantId: restaurant.id,
        email: "kitchen@chaikarahi.pk",
        name: "Chef Tariq (Kitchen)",
        passwordHash: demoPassHash,
        role: "KITCHEN",
      },
      {
        restaurantId: restaurant.id,
        email: "waiter@chaikarahi.pk",
        name: "Usman (Waiter)",
        passwordHash: demoPassHash,
        role: "WAITER",
      },
    ],
  });

  // 8 Tables
  const tables = [];
  for (let i = 1; i <= 8; i++) {
    const t = await prisma.table.create({
      data: {
        restaurantId: restaurant.id,
        tableNumber: i,
        label: i <= 6 ? `Table ${i}` : `Patio ${i}`,
        capacity: i % 2 === 0 ? 4 : 6,
      },
    });
    tables.push(t);
  }

  // 4 Categories & 14 Dishes
  const catChai = await prisma.category.create({
    data: { restaurantId: restaurant.id, name: "Chai & Beverages", sortOrder: 1 },
  });
  const catStarters = await prisma.category.create({
    data: { restaurantId: restaurant.id, name: "Starters & Rolls", sortOrder: 2 },
  });
  const catKarahi = await prisma.category.create({
    data: { restaurantId: restaurant.id, name: "Karahi & BBQ", sortOrder: 3 },
  });
  const catBreads = await prisma.category.create({
    data: { restaurantId: restaurant.id, name: "Breads & Desserts", sortOrder: 4 },
  });

  const dishes = await Promise.all([
    // Chai & Beverages (4)
    prisma.dish.create({
      data: {
        restaurantId: restaurant.id,
        categoryId: catChai.id,
        name: "Doodh Patti Chai",
        description: "Slow-simmered cardamom milk tea served piping hot.",
        price: 180,
        isVeg: true,
        prepTimeMins: 5,
      },
    }),
    prisma.dish.create({
      data: {
        restaurantId: restaurant.id,
        categoryId: catChai.id,
        name: "Peshawari Kahwa",
        description: "Fragrant green tea infused with cardamom and lemon.",
        price: 160,
        isVeg: true,
        prepTimeMins: 5,
      },
    }),
    prisma.dish.create({
      data: {
        restaurantId: restaurant.id,
        categoryId: catChai.id,
        name: "Sweet Lassi",
        description: "Chilled hand-churned yogurt lassi topped with malai.",
        price: 280,
        isVeg: true,
        prepTimeMins: 5,
      },
    }),
    prisma.dish.create({
      data: {
        restaurantId: restaurant.id,
        categoryId: catChai.id,
        name: "Mint Margarita",
        description: "Fresh mint, lime, and crushed ice cooler.",
        price: 320,
        isVeg: true,
        prepTimeMins: 5,
      },
    }),
    // Starters & Rolls (3)
    prisma.dish.create({
      data: {
        restaurantId: restaurant.id,
        categoryId: catStarters.id,
        name: "Chicken Tikka Paratha Roll",
        description: "Charcoal-grilled chicken tikka wrapped in flaky paratha with imli chutney.",
        price: 490,
        isVeg: false,
        prepTimeMins: 12,
      },
    }),
    prisma.dish.create({
      data: {
        restaurantId: restaurant.id,
        categoryId: catStarters.id,
        name: "Paneer Reshmi Roll",
        description: "Spiced cottage cheese cubes with mint mayo in crisp paratha.",
        price: 450,
        isVeg: true,
        prepTimeMins: 12,
      },
    }),
    prisma.dish.create({
      data: {
        restaurantId: restaurant.id,
        categoryId: catStarters.id,
        name: "Loaded Masala Fries",
        description: "Crispy fries tossed in chaat masala with garlic mayo.",
        price: 380,
        isVeg: true,
        prepTimeMins: 10,
      },
    }),
    // Karahi & BBQ (4)
    prisma.dish.create({
      data: {
        restaurantId: restaurant.id,
        categoryId: catKarahi.id,
        name: "Lahori Chicken Karahi (Half)",
        description: "Wok-cooked chicken with fresh tomatoes, ginger, and green chilies.",
        price: 1650,
        isVeg: false,
        prepTimeMins: 25,
      },
    }),
    prisma.dish.create({
      data: {
        restaurantId: restaurant.id,
        categoryId: catKarahi.id,
        name: "Shinwari Mutton Karahi (Half)",
        description: "Tender mutton simmered in traditional Shinwari style with black pepper.",
        price: 2650,
        isVeg: false,
        prepTimeMins: 30,
      },
    }),
    prisma.dish.create({
      data: {
        restaurantId: restaurant.id,
        categoryId: catKarahi.id,
        name: "Chicken Malai Boti",
        description: "Creamy, melt-in-mouth boneless chicken skewers grilled over charcoal.",
        price: 980,
        isVeg: false,
        prepTimeMins: 18,
      },
    }),
    prisma.dish.create({
      data: {
        restaurantId: restaurant.id,
        categoryId: catKarahi.id,
        name: "Beef Seekh Kabab (4 pcs)",
        description: "Juicy minced beef kababs with fresh coriander and spices.",
        price: 890,
        isVeg: false,
        prepTimeMins: 15,
      },
    }),
    // Breads & Desserts (3)
    prisma.dish.create({
      data: {
        restaurantId: restaurant.id,
        categoryId: catBreads.id,
        name: "Roghni Naan",
        description: "Soft tandoori naan brushed with butter and sesame seeds.",
        price: 120,
        isVeg: true,
        prepTimeMins: 5,
      },
    }),
    prisma.dish.create({
      data: {
        restaurantId: restaurant.id,
        categoryId: catBreads.id,
        name: "Garlic Naan",
        description: "Freshly baked naan topped with roasted garlic and coriander.",
        price: 150,
        isVeg: true,
        prepTimeMins: 5,
      },
    }),
    prisma.dish.create({
      data: {
        restaurantId: restaurant.id,
        categoryId: catBreads.id,
        name: "Matka Kulfi",
        description: "Traditional pistachio & cardamom kulfi served in a clay pot.",
        price: 260,
        isVeg: true,
        prepTimeMins: 3,
      },
    }),
  ]);

  // Inventory items
  await prisma.inventoryItem.createMany({
    data: [
      { restaurantId: restaurant.id, name: "Chicken Boneless", quantity: 18, unit: "kg", minThreshold: 5 },
      { restaurantId: restaurant.id, name: "Mutton Fresh", quantity: 12, unit: "kg", minThreshold: 5 },
      { restaurantId: restaurant.id, name: "Full Cream Milk", quantity: 24, unit: "liters", minThreshold: 8 },
      { restaurantId: restaurant.id, name: "Tomatoes", quantity: 4, unit: "kg", minThreshold: 6 },
      { restaurantId: restaurant.id, name: "Tandoori Flour", quantity: 35, unit: "kg", minThreshold: 10 },
    ],
  });

  // Sample Orders across tables
  const session7 = await prisma.tableSession.create({
    data: { restaurantId: restaurant.id, tableId: tables[6].id, isActive: true },
  });
  await prisma.order.create({
    data: {
      restaurantId: restaurant.id,
      tableId: tables[6].id,
      sessionId: session7.id,
      orderNumber: 101,
      status: "NEW",
      paymentStatus: "UNPAID",
      totalAmount: dishes[0].price * 2 + dishes[4].price,
      notes: "Extra mint chutney please",
      items: {
        create: [
          { dishId: dishes[0].id, dishName: dishes[0].name, unitPrice: dishes[0].price, quantity: 2 },
          { dishId: dishes[4].id, dishName: dishes[4].name, unitPrice: dishes[4].price, quantity: 1 },
        ],
      },
    },
  });

  const session3 = await prisma.tableSession.create({
    data: { restaurantId: restaurant.id, tableId: tables[2].id, isActive: true },
  });
  await prisma.order.create({
    data: {
      restaurantId: restaurant.id,
      tableId: tables[2].id,
      sessionId: session3.id,
      orderNumber: 102,
      status: "PREPARING",
      paymentStatus: "UNPAID",
      totalAmount: dishes[7].price + dishes[11].price * 3,
      items: {
        create: [
          { dishId: dishes[7].id, dishName: dishes[7].name, unitPrice: dishes[7].price, quantity: 1 },
          { dishId: dishes[11].id, dishName: dishes[11].name, unitPrice: dishes[11].price, quantity: 3 },
        ],
      },
    },
  });

  const session5 = await prisma.tableSession.create({
    data: { restaurantId: restaurant.id, tableId: tables[4].id, isActive: true },
  });
  await prisma.order.create({
    data: {
      restaurantId: restaurant.id,
      tableId: tables[4].id,
      sessionId: session5.id,
      orderNumber: 103,
      status: "READY",
      paymentStatus: "UNPAID",
      totalAmount: dishes[13].price * 2,
      items: {
        create: [
          { dishId: dishes[13].id, dishName: dishes[13].name, unitPrice: dishes[13].price, quantity: 2 },
        ],
      },
    },
  });

  const completedOrder = await prisma.order.create({
    data: {
      restaurantId: restaurant.id,
      tableId: tables[1].id,
      orderNumber: 104,
      status: "SERVED",
      paymentStatus: "PAID_QR",
      totalAmount: dishes[9].price + dishes[2].price * 2,
      guestPhone: "923009876543",
      whatsappOptIn: true,
      items: {
        create: [
          { dishId: dishes[9].id, dishName: dishes[9].name, unitPrice: dishes[9].price, quantity: 1 },
          { dishId: dishes[2].id, dishName: dishes[2].name, unitPrice: dishes[2].price, quantity: 2 },
        ],
      },
    },
  });

  await prisma.feedback.create({
    data: {
      restaurantId: restaurant.id,
      orderId: completedOrder.id,
      rating: 5,
      comment: "Amazing Malai Boti and super fast QR ordering!",
    },
  });

  console.log("Seed complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
