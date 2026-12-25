"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ChefHat,
  BellRing,
  UtensilsCrossed,
  QrCode,
  Package,
  Receipt,
  Settings,
  LogOut,
  ExternalLink,
} from "lucide-react";

interface Props {
  user: {
    name: string;
    email: string;
    role: string;
    restaurant: { name: string; slug: string } | null;
  };
}

export default function DashboardSidebar({ user }: Props) {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { href: "/dashboard", label: "Analytics", icon: LayoutDashboard, roles: ["OWNER", "SUPER_ADMIN"] },
    { href: "/dashboard/kitchen", label: "Kitchen Display", icon: ChefHat, roles: ["OWNER", "KITCHEN", "SUPER_ADMIN"] },
    { href: "/dashboard/alerts", label: "Waiter & Bill Alerts", icon: BellRing, roles: ["OWNER", "KITCHEN", "WAITER", "SUPER_ADMIN"] },
    { href: "/dashboard/orders", label: "Orders & Payments", icon: Receipt, roles: ["OWNER", "WAITER", "SUPER_ADMIN"] },
    { href: "/dashboard/menu", label: "Menu & Stock", icon: UtensilsCrossed, roles: ["OWNER", "SUPER_ADMIN"] },
    { href: "/dashboard/tables", label: "Tables & QR Tents", icon: QrCode, roles: ["OWNER", "SUPER_ADMIN"] },
    { href: "/dashboard/inventory", label: "Inventory", icon: Package, roles: ["OWNER", "KITCHEN", "SUPER_ADMIN"] },
    { href: "/dashboard/settings", label: "Settings & WhatsApp", icon: Settings, roles: ["OWNER", "SUPER_ADMIN"] },
  ].filter((item) => item.roles.includes(user.role));

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="no-print w-full md:w-64 bg-stone-900 text-stone-100 flex flex-col shrink-0 md:min-h-screen">
      <div className="p-5 border-b border-stone-800">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center font-bold">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-sm truncate">
              {user.restaurant?.name || "TableTap Admin"}
            </p>
            <p className="text-[11px] text-stone-400 uppercase tracking-wider">
              {user.role}
            </p>
          </div>
        </div>
        {user.restaurant?.slug && (
          <Link
            href={`/r/${user.restaurant.slug}/table/1`}
            target="_blank"
            className="mt-3 inline-flex items-center gap-1.5 text-xs text-brand-400 hover:text-brand-300"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Preview Table 1 Menu
          </Link>
        )}
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-x-auto md:overflow-visible flex md:flex-col gap-1 md:gap-0">
        {navItems.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition ${
                active
                  ? "bg-brand-600 text-white"
                  : "text-stone-300 hover:bg-stone-800 hover:text-white"
              }`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-stone-800 flex items-center justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold truncate">{user.name}</p>
          <p className="text-[11px] text-stone-400 truncate">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          title="Logout"
          className="p-2 rounded-lg text-stone-400 hover:text-white hover:bg-stone-800 transition"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}
