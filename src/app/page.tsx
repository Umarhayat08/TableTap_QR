import Link from "next/link";
import {
  QrCode,
  ChefHat,
  BellRing,
  BarChart3,
  MessageSquare,
  CreditCard,
  ArrowRight,
  UtensilsCrossed,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50/70 via-white to-stone-50">
      <header className="border-b border-stone-200/80 bg-white/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-sm">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg tracking-tight text-stone-900">
              TableTap <span className="text-brand-600">QR</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/r/chai-karahi-house/table/1"
              className="text-sm font-medium text-stone-700 hover:text-brand-600 px-3 py-2 rounded-lg transition"
            >
              Demo Menu (Table 1)
            </Link>
            <Link
              href="/login"
              className="text-sm font-semibold bg-stone-900 hover:bg-stone-800 text-white px-4 py-2 rounded-xl transition shadow-sm"
            >
              Staff / Owner Login
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
        <div className="text-center max-w-3xl mx-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-100 text-brand-800 text-xs font-semibold uppercase tracking-wider mb-6">
            All-in-One Dine-In QR &amp; Kitchen Platform
          </span>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-stone-900 leading-[1.1]">
            Scan. Order. Cook.{" "}
            <span className="text-brand-600">Serve faster.</span>
          </h1>
          <p className="mt-5 text-lg text-stone-600 leading-relaxed">
            A multi-tenant Restaurant QR Ordering &amp; Kitchen Management SaaS.
            Instant table menus, live Kitchen Display tickets, waiter &amp; bill
            alerts, direct-to-restaurant QR/Raast payments, and WhatsApp
            automation.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/r/chai-karahi-house/table/1"
              className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white font-semibold px-6 py-3.5 rounded-xl shadow-md shadow-brand-600/20 transition"
            >
              <QrCode className="w-5 h-5" />
              Try Demo Guest Menu (Table 1)
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/dashboard/kitchen"
              className="inline-flex items-center gap-2 bg-white hover:bg-stone-100 text-stone-900 font-semibold px-6 py-3.5 rounded-xl border border-stone-200 shadow-sm transition"
            >
              <ChefHat className="w-5 h-5 text-brand-600" />
              Open Kitchen Display
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 bg-stone-900 hover:bg-stone-800 text-white font-semibold px-6 py-3.5 rounded-xl shadow-sm transition"
            >
              <BarChart3 className="w-5 h-5" />
              Owner Dashboard
            </Link>
          </div>
        </div>

        <div className="mt-20 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: QrCode,
              title: "Table QR Menu & Cart",
              desc: "Mobile-first menu per table with live availability, add-on orders to active sessions, and printable table tents.",
            },
            {
              icon: ChefHat,
              title: "Live Kitchen Display (KDS)",
              desc: "Real-time New, Preparing, and Ready columns with elapsed timers, dish notes, and optional audio chime.",
            },
            {
              icon: BellRing,
              title: "Call Waiter & Request Bill",
              desc: "Persistent guest buttons that trigger instant alerts on the staff dashboard with Acknowledge & Resolve actions.",
            },
            {
              icon: CreditCard,
              title: "Direct-to-Restaurant Pay",
              desc: "Track Cash, Card, Raast, JazzCash, Easypaisa, or Bank QR. Owners upload their own payment QR directly.",
            },
            {
              icon: BarChart3,
              title: "Owner Analytics & Stock",
              desc: "Today's sales, open tables, top 5 dishes, busiest hours, one-click Out of Stock toggle, and CSV export.",
            },
            {
              icon: MessageSquare,
              title: "WhatsApp & Webhooks",
              desc: "New order alerts, closing day summaries, and opt-in post-meal feedback links via Meta Cloud API or webhooks.",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-sm hover:shadow-md transition"
            >
              <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mb-4">
                <f.icon className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-stone-900 text-lg">{f.title}</h3>
              <p className="mt-2 text-sm text-stone-600 leading-relaxed">
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
