"use client";

import { useEffect, useState, useCallback } from "react";
import { BellRing, Receipt, Check, CheckCircle2, Clock } from "lucide-react";
import { formatElapsedMinutes } from "@/lib/format";

interface WaiterAlert {
  id: string;
  type: "CALL_WAITER" | "REQUEST_BILL";
  status: "PENDING" | "ACKNOWLEDGED" | "RESOLVED";
  message: string | null;
  createdAt: string;
  table: { id: string; tableNumber: number; label: string | null };
}

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<WaiterAlert[]>([]);

  const loadAlerts = useCallback(async () => {
    const res = await fetch("/api/dashboard/alerts", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setAlerts(data.alerts || []);
    }
  }, []);

  useEffect(() => {
    void loadAlerts();
    const es = new EventSource("/api/sse");
    es.addEventListener("alert.created", () => void loadAlerts());
    es.addEventListener("alert.updated", () => void loadAlerts());
    return () => es.close();
  }, [loadAlerts]);

  async function updateAlert(id: string, status: "ACKNOWLEDGED" | "RESOLVED") {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status } : a))
    );
    await fetch(`/api/dashboard/alerts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
  }

  const activeAlerts = alerts.filter((a) => a.status !== "RESOLVED");
  const resolvedAlerts = alerts.filter((a) => a.status === "RESOLVED").slice(0, 15);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">
          Waiter &amp; Bill Requests
        </h1>
        <p className="text-sm text-stone-500">
          Real-time table alerts from guests
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {activeAlerts.map((alert) => (
          <div
            key={alert.id}
            className={`rounded-2xl p-5 border shadow-sm bg-white ${
              alert.status === "PENDING"
                ? "border-red-300 ring-2 ring-red-100"
                : "border-amber-200"
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full ${
                  alert.type === "REQUEST_BILL"
                    ? "bg-stone-900 text-white"
                    : "bg-brand-100 text-brand-800"
                }`}
              >
                {alert.type === "REQUEST_BILL" ? (
                  <Receipt className="w-3.5 h-3.5" />
                ) : (
                  <BellRing className="w-3.5 h-3.5" />
                )}
                {alert.type === "REQUEST_BILL" ? "Request Bill" : "Call Waiter"}
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-stone-500">
                <Clock className="w-3.5 h-3.5" />
                {formatElapsedMinutes(alert.createdAt)}
              </span>
            </div>

            <h3 className="text-xl font-extrabold text-stone-900">
              Table {alert.table.tableNumber}
            </h3>
            <p className="text-xs text-stone-500 mb-4">
              Status:{" "}
              <span className="font-semibold text-stone-700">
                {alert.status}
              </span>
            </p>

            <div className="flex gap-2">
              {alert.status === "PENDING" && (
                <button
                  type="button"
                  onClick={() => updateAlert(alert.id, "ACKNOWLEDGED")}
                  className="flex-1 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center justify-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" />
                  Acknowledge
                </button>
              )}
              <button
                type="button"
                onClick={() => updateAlert(alert.id, "RESOLVED")}
                className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Resolve
              </button>
            </div>
          </div>
        ))}

        {activeAlerts.length === 0 && (
          <div className="col-span-full bg-white rounded-2xl p-10 border border-stone-200 text-center text-sm text-stone-500">
            No active waiter or bill requests right now.
          </div>
        )}
      </div>

      {resolvedAlerts.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-200 p-5">
          <h2 className="text-sm font-bold text-stone-700 mb-3">
            Recently Resolved
          </h2>
          <div className="divide-y divide-stone-100">
            {resolvedAlerts.map((a) => (
              <div
                key={a.id}
                className="py-2.5 flex items-center justify-between text-xs text-stone-600"
              >
                <span>
                  <strong>Table {a.table.tableNumber}</strong> ·{" "}
                  {a.type === "REQUEST_BILL" ? "Bill Request" : "Call Waiter"}
                </span>
                <span className="text-emerald-700 font-semibold">Resolved</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
