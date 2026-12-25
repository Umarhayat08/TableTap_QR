"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ShoppingBag,
  Plus,
  Minus,
  BellRing,
  Receipt,
  CheckCircle2,
  Clock,
  ChefHat,
  Utensils,
  X,
  Loader2,
  Star,
} from "lucide-react";
import Link from "next/link";
import { formatCurrency } from "@/lib/format";

interface Dish {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  isAvailable: boolean;
  isVeg: boolean;
  prepTimeMins: number;
}

interface Category {
  id: string;
  name: string;
  description: string | null;
  dishes: Dish[];
}

interface OrderItem {
  id: string;
  dishId: string;
  dishName: string;
  unitPrice: number;
  quantity: number;
}

interface Order {
  id: string;
  orderNumber: number;
  status: "NEW" | "PREPARING" | "READY" | "SERVED" | "CANCELLED";
  paymentStatus: "UNPAID" | "PAID_CASH" | "PAID_CARD" | "PAID_QR";
  totalAmount: number;
  notes: string | null;
  createdAt: string;
  items: OrderItem[];
}

interface Restaurant {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  currency: string;
  paymentQrUrl: string | null;
  paymentDetails: string | null;
}

interface Props {
  restaurant: Restaurant;
  table: { id: string; tableNumber: number; label: string | null };
  initialCategories: Category[];
  initialOrders: Order[];
}

const STATUS_STEPS = [
  { key: "NEW", label: "Received", icon: Clock },
  { key: "PREPARING", label: "Preparing", icon: ChefHat },
  { key: "READY", label: "Ready", icon: BellRing },
  { key: "SERVED", label: "Served", icon: CheckCircle2 },
] as const;

export default function GuestMenuClient({
  restaurant,
  table,
  initialCategories,
  initialOrders,
}: Props) {
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [activeCatId, setActiveCatId] = useState<string>(
    initialCategories[0]?.id ?? ""
  );
  const [cart, setCart] = useState<Record<string, { dish: Dish; qty: number }>>(
    {}
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [billOpen, setBillOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [whatsappOptIn, setWhatsappOptIn] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [alertSending, setAlertSending] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const refreshMenuAndOrders = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/public/${restaurant.slug}/menu?table=${table.tableNumber}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const data = await res.json();
      if (data.categories) setCategories(data.categories);
      if (data.activeOrders) setOrders(data.activeOrders);
    } catch {
      // ignore transient network errors
    }
  }, [restaurant.slug, table.tableNumber]);

  // Real-time SSE subscription for live order status & menu stock updates
  useEffect(() => {
    const es = new EventSource(
      `/api/sse?restaurantId=${restaurant.id}&tableId=${table.id}`
    );

    es.addEventListener("order.created", () => {
      void refreshMenuAndOrders();
    });
    es.addEventListener("order.updated", (e) => {
      try {
        const msg = JSON.parse((e as MessageEvent).data);
        const updatedOrder = msg.payload as Order;
        setOrders((prev) => {
          const exists = prev.some((o) => o.id === updatedOrder.id);
          if (!exists) return [updatedOrder, ...prev];
          return prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o));
        });
      } catch {
        void refreshMenuAndOrders();
      }
    });
    es.addEventListener("menu.updated", () => {
      void refreshMenuAndOrders();
    });

    return () => es.close();
  }, [restaurant.id, table.id, refreshMenuAndOrders]);

  const cartItems = Object.values(cart);
  const cartCount = cartItems.reduce((s, c) => s + c.qty, 0);
  const cartTotal = cartItems.reduce((s, c) => s + c.dish.price * c.qty, 0);

  const sessionTotal = orders.reduce((s, o) => s + o.totalAmount, 0);
  const unpaidTotal = orders
    .filter((o) => o.paymentStatus === "UNPAID")
    .reduce((s, o) => s + o.totalAmount, 0);

  function addToCart(dish: Dish) {
    if (!dish.isAvailable) return;
    setCart((prev) => {
      const existing = prev[dish.id];
      return {
        ...prev,
        [dish.id]: { dish, qty: (existing?.qty || 0) + 1 },
      };
    });
  }

  function updateQty(dishId: string, delta: number) {
    setCart((prev) => {
      const existing = prev[dishId];
      if (!existing) return prev;
      const nextQty = existing.qty + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[dishId];
        return copy;
      }
      return { ...prev, [dishId]: { ...existing, qty: nextQty } };
    });
  }

  async function placeOrder() {
    if (cartItems.length === 0) return;
    setPlacing(true);
    try {
      const res = await fetch(`/api/public/${restaurant.slug}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableNumber: table.tableNumber,
          notes,
          guestPhone: guestPhone.trim() || undefined,
          whatsappOptIn,
          items: cartItems.map((c) => ({
            dishId: c.dish.id,
            quantity: c.qty,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to place order");
        setPlacing(false);
        return;
      }

      setCart({});
      setNotes("");
      setCartOpen(false);
      setOrders((prev) => [data.order, ...prev]);
      showToast(`Order #${data.order.orderNumber} sent to kitchen!`);
    } catch {
      showToast("Network error. Please try again.");
    } finally {
      setPlacing(false);
    }
  }

  async function sendAlert(type: "CALL_WAITER" | "REQUEST_BILL") {
    setAlertSending(type);
    try {
      const res = await fetch(`/api/public/${restaurant.slug}/alerts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableNumber: table.tableNumber,
          type,
        }),
      });
      if (res.ok) {
        if (type === "CALL_WAITER") {
          showToast("Waiter notified! Someone will be at your table shortly.");
        } else {
          showToast("Bill requested! Payment details shown below.");
          setBillOpen(true);
        }
      }
    } catch {
      showToast("Could not notify staff. Please try again.");
    } finally {
      setAlertSending(null);
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 pb-28 max-w-xl mx-auto shadow-sm bg-white">
      {/* Header */}
      <header className="bg-brand-600 text-white px-4 pt-5 pb-4 sticky top-0 z-20 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {restaurant.logoUrl ? (
              <img
                src={restaurant.logoUrl}
                alt={restaurant.name}
                className="w-10 h-10 rounded-xl object-cover bg-white"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center font-bold text-lg">
                {restaurant.name.charAt(0)}
              </div>
            )}
            <div>
              <h1 className="font-bold text-lg leading-tight">
                {restaurant.name}
              </h1>
              <span className="inline-block mt-0.5 text-xs font-semibold bg-white/20 px-2 py-0.5 rounded-md">
                {table.label || `Table ${table.tableNumber}`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => sendAlert("CALL_WAITER")}
              disabled={alertSending === "CALL_WAITER"}
              className="flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white text-xs font-semibold px-3 py-2 rounded-xl transition"
            >
              <BellRing className="w-3.5 h-3.5" />
              Call Waiter
            </button>
            <button
              type="button"
              onClick={() => sendAlert("REQUEST_BILL")}
              disabled={alertSending === "REQUEST_BILL"}
              className="flex items-center gap-1.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold px-3 py-2 rounded-xl transition"
            >
              <Receipt className="w-3.5 h-3.5" />
              Bill
            </button>
          </div>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-stone-900 text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-lg">
          {toast}
        </div>
      )}

      {/* Live Order Status Section */}
      {orders.length > 0 && (
        <section className="px-4 py-4 bg-orange-50/70 border-b border-orange-100">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-brand-800">
              Your Table Orders ({orders.length})
            </h2>
            <button
              type="button"
              onClick={() => setBillOpen(true)}
              className="text-xs font-semibold text-brand-700 underline"
            >
              Total: {formatCurrency(sessionTotal, restaurant.currency)}
            </button>
          </div>

          <div className="space-y-3">
            {orders.map((order) => {
              const currentIdx = STATUS_STEPS.findIndex(
                (s) => s.key === order.status
              );
              return (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl p-3.5 border border-orange-200/70 shadow-sm"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-sm text-stone-900">
                      Order #{order.orderNumber}
                    </span>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          order.paymentStatus === "UNPAID"
                            ? "bg-stone-100 text-stone-600"
                            : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {order.paymentStatus.replace("PAID_", "Paid · ")}
                      </span>
                      <span className="text-xs font-semibold text-stone-700">
                        {formatCurrency(order.totalAmount, restaurant.currency)}
                      </span>
                    </div>
                  </div>

                  {/* Stepper */}
                  <div className="grid grid-cols-4 gap-1 my-2.5">
                    {STATUS_STEPS.map((step, idx) => {
                      const active = idx <= currentIdx;
                      const Icon = step.icon;
                      return (
                        <div key={step.key} className="text-center">
                          <div
                            className={`h-1.5 rounded-full mb-1.5 transition-colors ${
                              active ? "bg-brand-600" : "bg-stone-200"
                            }`}
                          />
                          <div
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                              active ? "text-brand-700" : "text-stone-400"
                            }`}
                          >
                            <Icon className="w-3 h-3" />
                            {step.label}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-xs text-stone-600">
                    {order.items
                      .map((i) => `${i.quantity}× ${i.dishName}`)
                      .join(", ")}
                  </p>

                  {order.status === "SERVED" && (
                    <Link
                      href={`/r/${restaurant.slug}/feedback/${order.id}`}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                    >
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      Rate your meal
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Category Pills */}
      <nav className="sticky top-[72px] z-10 bg-white/95 backdrop-blur border-b border-stone-200 px-4 py-2.5 flex gap-2 overflow-x-auto no-scrollbar">
        {categories.map((cat) => (
          <a
            key={cat.id}
            href={`#cat-${cat.id}`}
            onClick={() => setActiveCatId(cat.id)}
            className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
              activeCatId === cat.id
                ? "bg-stone-900 text-white"
                : "bg-stone-100 text-stone-700 hover:bg-stone-200"
            }`}
          >
            {cat.name}
          </a>
        ))}
      </nav>

      {/* Menu List */}
      <main className="px-4 py-4 space-y-8">
        {categories.map((cat) => (
          <section key={cat.id} id={`cat-${cat.id}`} className="scroll-mt-32">
            <h2 className="text-lg font-bold text-stone-900 mb-3">
              {cat.name}
            </h2>
            <div className="space-y-3">
              {cat.dishes.map((dish) => {
                const inCart = cart[dish.id]?.qty || 0;
                return (
                  <div
                    key={dish.id}
                    className={`flex gap-3.5 p-3 rounded-2xl border transition ${
                      dish.isAvailable
                        ? "bg-white border-stone-200"
                        : "bg-stone-50 border-stone-200/70 opacity-65"
                    }`}
                  >
                    {dish.imageUrl ? (
                      <img
                        src={dish.imageUrl}
                        alt={dish.name}
                        className="w-20 h-20 rounded-xl object-cover shrink-0 bg-stone-100"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-xl bg-orange-50 text-brand-500 flex items-center justify-center shrink-0">
                        <Utensils className="w-6 h-6" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-sm text-stone-900 leading-snug">
                            {dish.name}
                          </h3>
                          {dish.isVeg && (
                            <span className="shrink-0 w-4 h-4 rounded border border-emerald-600 flex items-center justify-center">
                              <span className="w-2 h-2 rounded-full bg-emerald-600" />
                            </span>
                          )}
                        </div>
                        {dish.description && (
                          <p className="text-xs text-stone-500 mt-0.5 line-clamp-2">
                            {dish.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between mt-2">
                        <span className="font-bold text-sm text-stone-900">
                          {formatCurrency(dish.price, restaurant.currency)}
                        </span>

                        {!dish.isAvailable ? (
                          <span className="text-[11px] font-bold text-red-600 bg-red-50 px-2.5 py-1 rounded-lg">
                            Out of Stock
                          </span>
                        ) : inCart > 0 ? (
                          <div className="flex items-center gap-2 bg-brand-50 border border-brand-200 rounded-xl px-1.5 py-1">
                            <button
                              type="button"
                              onClick={() => updateQty(dish.id, -1)}
                              className="w-6 h-6 rounded-lg bg-white text-brand-700 flex items-center justify-center shadow-sm"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-xs font-bold text-brand-800 min-w-[16px] text-center">
                              {inCart}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(dish.id, 1)}
                              className="w-6 h-6 rounded-lg bg-brand-600 text-white flex items-center justify-center shadow-sm"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addToCart(dish)}
                            className="px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition"
                          >
                            Add
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </main>

      {/* Sticky Bottom Cart Bar */}
      {cartCount > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-lg z-30">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="w-full bg-stone-900 hover:bg-stone-800 text-white rounded-2xl px-5 py-3.5 shadow-xl flex items-center justify-between transition"
          >
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-brand-400" />
              <span className="font-semibold text-sm">
                {cartCount} {cartCount === 1 ? "item" : "items"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm">
                {formatCurrency(cartTotal, restaurant.currency)}
              </span>
              <span className="bg-brand-600 text-white text-xs font-bold px-3 py-1 rounded-lg">
                View Cart
              </span>
            </div>
          </button>
        </div>
      )}

      {/* Cart Drawer Modal */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center">
          <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl p-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-stone-900">
                Your Order · Table {table.tableNumber}
              </h2>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="p-2 rounded-full hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 mb-4">
              {cartItems.map(({ dish, qty }) => (
                <div
                  key={dish.id}
                  className="flex items-center justify-between py-2 border-b border-stone-100"
                >
                  <div>
                    <p className="font-semibold text-sm text-stone-900">
                      {dish.name}
                    </p>
                    <p className="text-xs text-stone-500">
                      {formatCurrency(dish.price, restaurant.currency)} each
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => updateQty(dish.id, -1)}
                      className="w-7 h-7 rounded-lg border border-stone-300 flex items-center justify-center"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-sm font-bold w-5 text-center">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(dish.id, 1)}
                      className="w-7 h-7 rounded-lg bg-brand-600 text-white flex items-center justify-center"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3 mb-5">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Kitchen Notes (optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Less spicy, extra raita..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  WhatsApp / Phone Number (optional)
                </label>
                <input
                  type="tel"
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="e.g. 923001234567"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-stone-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={whatsappOptIn}
                  onChange={(e) => setWhatsappOptIn(e.target.checked)}
                  className="mt-0.5 rounded border-stone-300 text-brand-600 focus:ring-brand-500"
                />
                <span>
                  I agree to receive order updates &amp; a post-meal feedback
                  link on WhatsApp.
                </span>
              </label>
            </div>

            <button
              type="button"
              onClick={placeOrder}
              disabled={placing}
              className="w-full py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              {placing && <Loader2 className="w-4 h-4 animate-spin" />}
              {orders.length > 0 ? "Add Items to Table" : "Place Order"} ·{" "}
              {formatCurrency(cartTotal, restaurant.currency)}
            </button>
          </div>
        </div>
      )}

      {/* Bill & Direct Payment QR Modal */}
      {billOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-stone-900">
                Table {table.tableNumber} Bill
              </h2>
              <button
                type="button"
                onClick={() => setBillOpen(false)}
                className="p-2 rounded-full hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-stone-50 rounded-2xl p-4 mb-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-stone-600">Session Total</span>
                <span className="font-bold text-stone-900">
                  {formatCurrency(sessionTotal, restaurant.currency)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-stone-600">Amount Due</span>
                <span className="font-bold text-brand-600">
                  {formatCurrency(unpaidTotal, restaurant.currency)}
                </span>
              </div>
            </div>

            {(restaurant.paymentQrUrl || restaurant.paymentDetails) && (
              <div className="border border-stone-200 rounded-2xl p-4 text-center mb-4">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">
                  Pay Direct to {restaurant.name}
                </p>
                {restaurant.paymentQrUrl && (
                  <img
                    src={restaurant.paymentQrUrl}
                    alt="Payment QR"
                    className="w-48 h-48 mx-auto rounded-xl object-contain border border-stone-100 mb-3"
                  />
                )}
                {restaurant.paymentDetails && (
                  <p className="text-xs text-stone-700 whitespace-pre-line bg-stone-50 p-3 rounded-xl">
                    {restaurant.paymentDetails}
                  </p>
                )}
              </div>
            )}

            <p className="text-xs text-center text-stone-500">
              You can pay via QR / Raast / JazzCash / Easypaisa above, or pay by
              Cash / Card at the counter.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
