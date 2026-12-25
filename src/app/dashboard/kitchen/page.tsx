"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Volume2, VolumeX, Clock, ChefHat, CheckCircle2, BellRing } from "lucide-react";
import { formatElapsedMinutes } from "@/lib/format";

interface OrderItem {
  id: string;
  dishName: string;
  quantity: number;
  notes: string | null;
}

interface KitchenOrder {
  id: string;
  restaurantId: string;
  orderNumber: number;
  status: "NEW" | "PREPARING" | "READY" | "SERVED" | "CANCELLED";
  notes: string | null;
  createdAt: string;
  table: { id: string; tableNumber: number; label: string | null };
  items: OrderItem[];
}

function playChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    // AudioContext may require user interaction first
  }
}

export default function KitchenDisplayPage() {
  const [orders, setOrders] = useState<KitchenOrder[]>([]);
  const [soundOn, setSoundOn] = useState(true);
  const [pendingAlerts, setPendingAlerts] = useState(0);
  const [, setTick] = useState(0);
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;

  const loadOrders = useCallback(async () => {
    const [ordRes, alertRes] = await Promise.all([
      fetch("/api/dashboard/orders?scope=kitchen", { cache: "no-store" }),
      fetch("/api/dashboard/alerts", { cache: "no-store" }),
    ]);
    if (ordRes.ok) {
      const data = await ordRes.json();
      setOrders(data.orders || []);
    }
    if (alertRes.ok) {
      const aData = await alertRes.json();
      const pending = (aData.alerts || []).filter(
        (a: { status: string }) => a.status === "PENDING"
      ).length;
      setPendingAlerts(pending);
    }
  }, []);

  useEffect(() => {
    void loadOrders();

    // Refresh elapsed timers every 30s
    const timer = setInterval(() => setTick((t) => t + 1), 30000);

    const es = new EventSource("/api/sse");
    es.addEventListener("order.created", (e) => {
      if (soundRef.current) playChime();
      try {
        const msg = JSON.parse((e as MessageEvent).data);
        const newOrder = msg.payload as KitchenOrder;
        setOrders((prev) =>
          prev.some((o) => o.id === newOrder.id) ? prev : [...prev, newOrder]
        );
      } catch {
        void loadOrders();
      }
    });
    es.addEventListener("order.updated", () => {
      void loadOrders();
    });
    es.addEventListener("alert.created", () => {
      if (soundRef.current) playChime();
      void loadOrders();
    });
    es.addEventListener("alert.updated", () => {
      void loadOrders();
    });

    return () => {
      clearInterval(timer);
      es.close();
    };
  }, [loadOrders]);

  async function updateStatus(
    orderId: string,
    status: "PREPARING" | "READY" | "SERVED"
  ) {
    setOrders((prev) =>
      status === "SERVED"
        ? prev.filter((o) => o.id !== orderId)
        : prev.map((o) => (o.id === orderId ? { ...o, status } : o))
    );
    await fetch(`/api/dashboard/orders/${orderId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
  }

  const columns: Array<{
    key: "NEW" | "PREPARING" | "READY";
    title: string;
    badge: string;
    actionLabel: string;
    nextStatus: "PREPARING" | "READY" | "SERVED";
    btnClass: string;
  }> = [
    {
      key: "NEW",
      title: "New Orders",
      badge: "bg-amber-100 text-amber-800",
      actionLabel: "Start Preparing",
      nextStatus: "PREPARING",
      btnClass: "bg-brand-600 hover:bg-brand-700 text-white",
    },
    {
      key: "PREPARING",
      title: "Preparing",
      badge: "bg-blue-100 text-blue-800",
      actionLabel: "Mark Ready",
      nextStatus: "READY",
      btnClass: "bg-emerald-600 hover:bg-emerald-700 text-white",
    },
    {
      key: "READY",
      title: "Ready to Serve",
      badge: "bg-emerald-100 text-emerald-800",
      actionLabel: "Mark Served",
      nextStatus: "SERVED",
      btnClass: "bg-stone-900 hover:bg-stone-800 text-white",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 flex items-center gap-2">
            <ChefHat className="w-6 h-6 text-brand-600" />
            Kitchen Display System (Live)
          </h1>
          <p className="text-sm text-stone-500">
            Real-time tickets · Auto-updates without refresh
          </p>
        </div>

        <div className="flex items-center gap-3">
          {pendingAlerts > 0 && (
            <a
              href="/dashboard/alerts"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-bold animate-pulse"
            >
              <BellRing className="w-4 h-4" />
              {pendingAlerts} Waiter/Bill Alert{pendingAlerts > 1 ? "s" : ""}
            </a>
          )}
          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
              soundOn
                ? "bg-white border-stone-300 text-stone-800"
                : "bg-stone-200 border-stone-300 text-stone-600"
            }`}
          >
            {soundOn ? (
              <Volume2 className="w-4 h-4 text-brand-600" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
            Chime {soundOn ? "On" : "Muted"}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        {columns.map((col) => {
          const colOrders = orders.filter((o) => o.status === col.key);
          return (
            <div
              key={col.key}
              className="bg-stone-100/80 rounded-2xl p-4 border border-stone-200 min-h-[500px]"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-stone-900">{col.title}</h2>
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded-full ${col.badge}`}
                >
                  {colOrders.length}
                </span>
              </div>

              <div className="space-y-3">
                {colOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl p-4 border border-stone-200 shadow-sm"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <span className="text-base font-extrabold text-stone-900">
                          Table {order.table.tableNumber}
                        </span>
                        <span className="ml-2 text-xs font-semibold text-stone-500">
                          #{order.orderNumber}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600 bg-stone-100 px-2 py-1 rounded-lg">
                        <Clock className="w-3.5 h-3.5" />
                        {formatElapsedMinutes(order.createdAt)}
                      </span>
                    </div>

                    <ul className="space-y-1.5 my-3 border-y border-stone-100 py-2.5">
                      {order.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-start gap-2 text-sm"
                        >
                          <span className="font-extrabold text-brand-700 min-w-[24px]">
                            {item.quantity}×
                          </span>
                          <span className="font-medium text-stone-900">
                            {item.dishName}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {order.notes && (
                      <p className="text-xs bg-amber-50 text-amber-900 px-3 py-2 rounded-xl mb-3 font-medium">
                        Note: {order.notes}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={() => updateStatus(order.id, col.nextStatus)}
                      className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${col.btnClass}`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {col.actionLabel}
                    </button>
                  </div>
                ))}

                {colOrders.length === 0 && (
                  <p className="text-center text-xs text-stone-400 py-12">
                    No tickets in {col.title.toLowerCase()}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
