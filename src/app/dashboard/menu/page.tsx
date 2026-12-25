"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, Trash2, Upload, Loader2 } from "lucide-react";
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
}

interface Category {
  id: string;
  name: string;
  dishes: Dish[];
}

export default function MenuManagerPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [newCatName, setNewCatName] = useState("");
  const [dishForm, setDishForm] = useState({
    categoryId: "",
    name: "",
    description: "",
    price: "",
    imageUrl: "",
    isVeg: false,
  });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadMenu = useCallback(async () => {
    const res = await fetch("/api/dashboard/categories", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setCategories(data.categories || []);
      if (data.categories?.length > 0 && !dishForm.categoryId) {
        setDishForm((f) => ({ ...f, categoryId: data.categories[0].id }));
      }
    }
  }, [dishForm.categoryId]);

  useEffect(() => {
    void loadMenu();
  }, [loadMenu]);

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await fetch("/api/dashboard/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCatName }),
    });
    setNewCatName("");
    void loadMenu();
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (data.url) {
      setDishForm((f) => ({ ...f, imageUrl: data.url }));
    }
    setUploading(false);
  }

  async function addDish(e: React.FormEvent) {
    e.preventDefault();
    if (!dishForm.categoryId || !dishForm.name || !dishForm.price) return;
    setSaving(true);
    await fetch("/api/dashboard/dishes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryId: dishForm.categoryId,
        name: dishForm.name,
        description: dishForm.description,
        price: parseInt(dishForm.price, 10),
        imageUrl: dishForm.imageUrl || null,
        isVeg: dishForm.isVeg,
      }),
    });
    setDishForm((f) => ({
      ...f,
      name: "",
      description: "",
      price: "",
      imageUrl: "",
      isVeg: false,
    }));
    setSaving(false);
    void loadMenu();
  }

  async function toggleAvailability(dish: Dish) {
    await fetch(`/api/dashboard/dishes/${dish.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: !dish.isAvailable }),
    });
    void loadMenu();
  }

  async function deleteDish(id: string) {
    await fetch(`/api/dashboard/dishes/${id}`, { method: "DELETE" });
    void loadMenu();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">
          Menu &amp; Out-of-Stock Manager
        </h1>
        <p className="text-sm text-stone-500">
          Changes sync immediately to guest QR menus
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Add Category & Dish */}
        <div className="space-y-5">
          <form
            onSubmit={addCategory}
            className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-3"
          >
            <h2 className="font-bold text-sm text-stone-900">Add Category</h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="e.g. Karahi & BBQ"
                className="flex-1 px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-stone-900 text-white text-sm font-semibold"
              >
                Add
              </button>
            </div>
          </form>

          <form
            onSubmit={addDish}
            className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-3"
          >
            <h2 className="font-bold text-sm text-stone-900">Add New Dish</h2>
            <select
              value={dishForm.categoryId}
              onChange={(e) =>
                setDishForm((f) => ({ ...f, categoryId: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={dishForm.name}
              onChange={(e) =>
                setDishForm((f) => ({ ...f, name: e.target.value }))
              }
              placeholder="Dish name"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
            <input
              type="number"
              required
              min={0}
              value={dishForm.price}
              onChange={(e) =>
                setDishForm((f) => ({ ...f, price: e.target.value }))
              }
              placeholder="Price (e.g. 450)"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
            <textarea
              rows={2}
              value={dishForm.description}
              onChange={(e) =>
                setDishForm((f) => ({ ...f, description: e.target.value }))
              }
              placeholder="Short description"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />

            <label className="flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer">
              <Upload className="w-4 h-4 text-brand-600" />
              <span>
                {uploading
                  ? "Uploading..."
                  : dishForm.imageUrl
                  ? "Image uploaded"
                  : "Upload dish photo (optional)"}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>

            <label className="flex items-center gap-2 text-xs text-stone-700">
              <input
                type="checkbox"
                checked={dishForm.isVeg}
                onChange={(e) =>
                  setDishForm((f) => ({ ...f, isVeg: e.target.checked }))
                }
              />
              Vegetarian dish
            </label>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold flex items-center justify-center gap-1.5"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              Add Dish
            </button>
          </form>
        </div>

        {/* Dish List */}
        <div className="lg:col-span-2 space-y-5">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm"
            >
              <h3 className="font-bold text-stone-900 mb-3">{cat.name}</h3>
              <div className="divide-y divide-stone-100">
                {cat.dishes.map((dish) => (
                  <div
                    key={dish.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {dish.imageUrl && (
                        <img
                          src={dish.imageUrl}
                          alt={dish.name}
                          className="w-12 h-12 rounded-xl object-cover shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-stone-900 truncate">
                          {dish.name}
                        </p>
                        <p className="text-xs text-stone-500">
                          {formatCurrency(dish.price)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleAvailability(dish)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                          dish.isAvailable
                            ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                            : "bg-red-100 text-red-700 hover:bg-red-200"
                        }`}
                      >
                        {dish.isAvailable ? "In Stock" : "Out of Stock"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteDish(dish.id)}
                        className="p-1.5 text-stone-400 hover:text-red-600"
                        title="Delete dish"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
                {cat.dishes.length === 0 && (
                  <p className="text-xs text-stone-400 py-3">
                    No dishes in this category yet.
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
