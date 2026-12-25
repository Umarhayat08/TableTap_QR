"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, Minus, AlertTriangle, Trash2 } from "lucide-react";

interface InventoryItem {
  id: string;
  name: string;
  sku: string | null;
  quantity: number;
  unit: string;
  minThreshold: number;
}

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("10");
  const [unit, setUnit] = useState("kg");
  const [minThreshold, setMinThreshold] = useState("5");

  const loadItems = useCallback(async () => {
    const res = await fetch("/api/dashboard/inventory", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setItems(data.items || []);
    }
  }, []);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await fetch("/api/dashboard/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        quantity: parseFloat(quantity) || 0,
        unit,
        minThreshold: parseFloat(minThreshold) || 5,
      }),
    });
    setName("");
    void loadItems();
  }

  async function adjustQty(item: InventoryItem, delta: number) {
    const nextQty = Math.max(0, Number((item.quantity + delta).toFixed(2)));
    await fetch(`/api/dashboard/inventory/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity: nextQty }),
    });
    void loadItems();
  }

  async function removeItem(id: string) {
    await fetch(`/api/dashboard/inventory/${id}`, { method: "DELETE" });
    void loadItems();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">
          Stock &amp; Inventory
        </h1>
        <p className="text-sm text-stone-500">
          Track kitchen ingredients and get low-stock warnings
        </p>
      </div>

      <form
        onSubmit={addItem}
        className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-wrap items-end gap-3"
      >
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Ingredient / Item
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Chicken Boneless"
            className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Qty
          </label>
          <input
            type="number"
            step="0.5"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-24 px-3 py-2 rounded-xl border border-stone-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Unit
          </label>
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-300 text-sm"
          >
            <option value="kg">kg</option>
            <option value="liters">liters</option>
            <option value="pcs">pcs</option>
            <option value="packs">packs</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Low Alert At
          </label>
          <input
            type="number"
            step="0.5"
            value={minThreshold}
            onChange={(e) => setMinThreshold(e.target.value)}
            className="w-24 px-3 py-2 rounded-xl border border-stone-300 text-sm"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Add Stock
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-stone-200 overflow-x-auto shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Current Stock</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Quick Adjust</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {items.map((item) => {
              const low = item.quantity <= item.minThreshold;
              return (
                <tr key={item.id}>
                  <td className="px-4 py-3 font-semibold text-stone-900">
                    {item.name}
                  </td>
                  <td className="px-4 py-3 font-bold">
                    {item.quantity} {item.unit}
                  </td>
                  <td className="px-4 py-3">
                    {low ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-100 text-red-700 text-xs font-bold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Low Stock
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                        OK
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => adjustQty(item, -1)}
                        className="w-7 h-7 rounded-lg border border-stone-300 flex items-center justify-center hover:bg-stone-100"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustQty(item, 1)}
                        className="w-7 h-7 rounded-lg border border-stone-300 flex items-center justify-center hover:bg-stone-100"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="text-stone-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
