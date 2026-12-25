"use client";

import { useEffect, useState, useCallback } from "react";
import { Printer, Plus, ExternalLink, Trash2 } from "lucide-react";

interface TableItem {
  id: string;
  tableNumber: number;
  label: string | null;
  capacity: number;
  menuUrl: string;
  qrSvg: string;
}

export default function TablesPage() {
  const [restaurantName, setRestaurantName] = useState("");
  const [tables, setTables] = useState<TableItem[]>([]);
  const [tableNumber, setTableNumber] = useState("");
  const [label, setLabel] = useState("");
  const [capacity, setCapacity] = useState("4");

  const loadTables = useCallback(async () => {
    const res = await fetch("/api/dashboard/tables", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setRestaurantName(data.restaurant?.name || "");
      setTables(data.tables || []);
    }
  }, []);

  useEffect(() => {
    void loadTables();
  }, [loadTables]);

  async function addTable(e: React.FormEvent) {
    e.preventDefault();
    if (!tableNumber) return;
    await fetch("/api/dashboard/tables", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tableNumber: parseInt(tableNumber, 10),
        label: label.trim() || undefined,
        capacity: parseInt(capacity, 10) || 4,
      }),
    });
    setTableNumber("");
    setLabel("");
    void loadTables();
  }

  async function deleteTable(id: string) {
    await fetch(`/api/dashboard/tables/${id}`, { method: "DELETE" });
    void loadTables();
  }

  function downloadSvg(t: TableItem) {
    const blob = new Blob([t.qrSvg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `table-${t.tableNumber}-qr.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">
            Tables &amp; Printable QR Tents
          </h1>
          <p className="text-sm text-stone-500">
            Print table tents directly as PDF or download individual QR SVGs
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold transition"
        >
          <Printer className="w-4 h-4" />
          Print Table Tents (PDF)
        </button>
      </div>

      <form
        onSubmit={addTable}
        className="no-print bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-wrap items-end gap-3"
      >
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Table #
          </label>
          <input
            type="number"
            required
            min={1}
            value={tableNumber}
            onChange={(e) => setTableNumber(e.target.value)}
            placeholder="9"
            className="w-24 px-3 py-2 rounded-xl border border-stone-300 text-sm"
          />
        </div>
        <div className="flex-1 min-w-[160px]">
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Label (optional)
          </label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Patio 1 or VIP"
            className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Seats
          </label>
          <input
            type="number"
            min={1}
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            className="w-20 px-3 py-2 rounded-xl border border-stone-300 text-sm"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Add Table
        </button>
      </form>

      {/* Printable Table Tent Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 print:grid-cols-2 print:gap-6">
        {tables.map((t) => (
          <div
            key={t.id}
            className="bg-white rounded-3xl border-2 border-stone-200 p-6 text-center shadow-sm flex flex-col items-center justify-between break-inside-avoid"
          >
            <div className="w-full">
              <p className="text-xs font-bold uppercase tracking-widest text-brand-600">
                {restaurantName}
              </p>
              <h3 className="text-2xl font-extrabold text-stone-900 mt-1">
                {t.label || `Table ${t.tableNumber}`}
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Scan to view menu &amp; order
              </p>
            </div>

            <div
              className="my-4 w-44 h-44 flex items-center justify-center [&>svg]:w-full [&>svg]:h-full"
              dangerouslySetInnerHTML={{ __html: t.qrSvg }}
            />

            <p className="text-[11px] font-medium text-stone-400">
              No app needed · Instant kitchen order
            </p>

            <div className="no-print mt-4 pt-3 border-t border-stone-100 w-full flex items-center justify-between text-xs">
              <a
                href={t.menuUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-brand-600 font-semibold hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open
              </a>
              <button
                type="button"
                onClick={() => downloadSvg(t)}
                className="text-stone-700 font-semibold hover:underline"
              >
                Download SVG
              </button>
              <button
                type="button"
                onClick={() => deleteTable(t.id)}
                className="text-stone-400 hover:text-red-600"
                title="Delete table"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
