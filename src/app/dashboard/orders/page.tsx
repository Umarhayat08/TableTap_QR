"use client";

import { useEffect, useState, useCallback } from "react";
import { formatCurrency } from "@/lib/format";

interface Order {
  id: string;
  orderNumber: number;
  status: string;
  paymentStatus: "UNPAID" | "PAID_CASH" | "PAID_CARD" | "PAID_QR";
  totalAmount: number;
  createdAt: string;
  table: { tableNumber: number };
  items: Array<{ id: string; dishName: string; quantity: number }>;
  feedback: { rating: number } | null;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);

  const loadOrders = useCallback(async () => {
    const res = await fetch("/api/dashboard/orders", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders || []);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
    const es = new EventSource("/api/sse");
    es.addEventListener("order.created", () => void loadOrders());
    es.addEventListener("order.updated", () => void loadOrders());
    return () => es.close();
  }, [loadOrders]);

  async function updatePayment(
    orderId: string,
    paymentStatus: Order["paymentStatus"],
    closeSession = false
  ) {
    await fetch(`/api/dashboard/orders/${orderId}/payment`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentStatus, closeSession }),
    });
    void loadOrders();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">
          Orders &amp; Payments
        </h1>
        <p className="text-sm text-stone-500">
          Track Cash, Card, or QR / Raast / JazzCash / Easypaisa payments
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 overflow-x-auto shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Table</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {orders.map((order) => (
              <tr key={order.id} className="hover:bg-stone-50/60">
                <td className="px-4 py-3 font-bold">#{order.orderNumber}</td>
                <td className="px-4 py-3 font-semibold">
                  Table {order.table.tableNumber}
                </td>
                <td className="px-4 py-3 text-xs text-stone-600 max-w-xs">
                  {order.items
                    .map((i) => `${i.quantity}× ${i.dishName}`)
                    .join(", ")}
                </td>
                <td className="px-4 py-3">
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-stone-100 text-stone-700">
                    {order.status}
                  </span>
                </td>
                <td className="px-4 py-3 font-bold">
                  {formatCurrency(order.totalAmount)}
                </td>
                <td className="px-4 py-3">
                  <select
                    value={order.paymentStatus}
                    onChange={(e) =>
                      updatePayment(
                        order.id,
                        e.target.value as Order["paymentStatus"],
                        e.target.value !== "UNPAID"
                      )
                    }
                    className={`text-xs font-bold px-2.5 py-1.5 rounded-lg border ${
                      order.paymentStatus === "UNPAID"
                        ? "border-amber-300 bg-amber-50 text-amber-800"
                        : "border-emerald-300 bg-emerald-50 text-emerald-800"
                    }`}
                  >
                    <option value="UNPAID">Unpaid</option>
                    <option value="PAID_CASH">Paid (Cash)</option>
                    <option value="PAID_CARD">Paid (Card)</option>
                    <option value="PAID_QR">Paid (QR / Raast / Bank)</option>
                  </select>
                </td>
                <td className="px-4 py-3">
                  {order.paymentStatus !== "UNPAID" && (
                    <button
                      type="button"
                      onClick={() =>
                        updatePayment(order.id, order.paymentStatus, true)
                      }
                      className="text-xs font-semibold text-stone-600 hover:text-stone-900 underline"
                    >
                      Close Table
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
