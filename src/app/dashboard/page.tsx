"use client";

import { useEffect, useState } from "react";
import {
  TrendingUp,
  ShoppingBag,
  Users,
  Download,
  Send,
  Star,
  Loader2,
} from "lucide-react";
import { formatCurrency } from "@/lib/format";

interface AnalyticsData {
  currency: string;
  restaurantName: string;
  todaySales: number;
  todayOrderCount: number;
  openTables: number;
  monthSales: number;
  monthOrderCount: number;
  topDishes: Array<{ name: string; qty: number; revenue: number }>;
  hourly: Array<{ hour: number; orders: number; sales: number }>;
  avgRating: number | null;
  recentFeedbacks: Array<{
    id: string;
    rating: number;
    comment: string | null;
    createdAt: string;
  }>;
}

export default function DashboardAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [sendingClosing, setSendingClosing] = useState(false);
  const [closingMsg, setClosingMsg] = useState("");

  useEffect(() => {
    fetch("/api/dashboard/analytics")
      .then(async (r) => {
        if (r.status === 403) {
          setForbidden(true);
          setLoading(false);
          return;
        }
        const d = await r.json();
        if (r.ok && d && !d.error) {
          setData(d);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function triggerClosingSummary() {
    setSendingClosing(true);
    setClosingMsg("");
    try {
      const res = await fetch("/api/dashboard/reports/closing", {
        method: "POST",
      });
      const json = await res.json();
      setClosingMsg(
        `Closing summary dispatched! (${json.payload?.totalOrders ?? 0} orders, ${formatCurrency(json.payload?.totalSales ?? 0, data?.currency)})`
      );
    } catch {
      setClosingMsg("Failed to dispatch closing summary.");
    } finally {
      setSendingClosing(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
      </div>
    );
  }

  if (forbidden || !data) {
    return (
      <div className="bg-white rounded-2xl border border-stone-200 p-8 max-w-lg">
        <h1 className="text-xl font-bold text-stone-900">
          Owner Analytics Restricted
        </h1>
        <p className="text-sm text-stone-600 mt-2">
          {forbidden
            ? "Your current staff account does not have Owner permissions for financial analytics. Use the sidebar to open Kitchen Display or Waiter & Bill Alerts, or sign in as Owner (owner@chaikarahi.pk)."
            : "Could not load analytics data."}
        </p>
      </div>
    );
  }

  const maxHourlyOrders = Math.max(1, ...data.hourly.map((h) => h.orders));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">
            Owner Dashboard &amp; Analytics
          </h1>
          <p className="text-sm text-stone-500">
            Live performance overview for {data.restaurantName}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={triggerClosingSummary}
            disabled={sendingClosing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold transition disabled:opacity-60"
          >
            {sendingClosing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            Send Closing Summary
          </button>
          <a
            href="/api/dashboard/analytics?export=csv"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-stone-300 hover:bg-stone-100 text-stone-800 text-sm font-semibold transition"
          >
            <Download className="w-4 h-4" />
            Export Monthly CSV
          </a>
        </div>
      </div>

      {closingMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
          {closingMsg}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold uppercase">
            <span>Today&apos;s Sales</span>
            <TrendingUp className="w-4 h-4 text-brand-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-stone-900">
            {formatCurrency(data.todaySales, data.currency)}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Month: {formatCurrency(data.monthSales, data.currency)}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold uppercase">
            <span>Today&apos;s Orders</span>
            <ShoppingBag className="w-4 h-4 text-brand-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-stone-900">
            {data.todayOrderCount}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Month: {data.monthOrderCount} orders
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold uppercase">
            <span>Open Tables</span>
            <Users className="w-4 h-4 text-brand-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-stone-900">
            {data.openTables}
          </p>
          <p className="mt-1 text-xs text-stone-500">Active dining sessions</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold uppercase">
            <span>Guest Rating</span>
            <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-stone-900">
            {data.avgRating ? `${data.avgRating} / 5` : "No ratings"}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {data.recentFeedbacks.length} recent reviews
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Top 5 Dishes */}
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
          <h2 className="font-bold text-stone-900 mb-4">
            Top 5 Dishes (This Month)
          </h2>
          {data.topDishes.length === 0 ? (
            <p className="text-sm text-stone-500">No orders yet this month.</p>
          ) : (
            <div className="space-y-3">
              {data.topDishes.map((dish, idx) => (
                <div
                  key={dish.name}
                  className="flex items-center justify-between py-2 border-b border-stone-100 last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-brand-100 text-brand-700 text-xs font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <span className="font-semibold text-sm text-stone-800">
                      {dish.name}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-stone-900">
                      {dish.qty} sold
                    </p>
                    <p className="text-xs text-stone-500">
                      {formatCurrency(dish.revenue, data.currency)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Busiest Hours */}
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
          <h2 className="font-bold text-stone-900 mb-4">
            Busiest Hours (Orders by Hour)
          </h2>
          <div className="flex items-end gap-1 h-44 pt-4">
            {data.hourly.map((h) => {
              const pct = Math.round((h.orders / maxHourlyOrders) * 100);
              return (
                <div
                  key={h.hour}
                  className="flex-1 flex flex-col items-center justify-end h-full group"
                  title={`${h.hour}:00 — ${h.orders} orders`}
                >
                  <div
                    className="w-full bg-brand-500/85 group-hover:bg-brand-600 rounded-t transition-all"
                    style={{ height: `${Math.max(4, pct)}%` }}
                  />
                  {h.hour % 4 === 0 && (
                    <span className="text-[10px] text-stone-400 mt-1">
                      {h.hour}h
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
