"use client";

import { useEffect, useState } from "react";
import { Save, Upload, Loader2 } from "lucide-react";

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [form, setForm] = useState({
    name: "",
    currency: "PKR",
    address: "",
    phone: "",
    paymentQrUrl: "",
    paymentDetails: "",
    whatsappEnabled: false,
    ownerWhatsappNumber: "",
    webhookNewOrderUrl: "",
    webhookClosingSummaryUrl: "",
    webhookFeedbackUrl: "",
  });

  useEffect(() => {
    fetch("/api/dashboard/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.restaurant) {
          setForm({
            name: d.restaurant.name || "",
            currency: d.restaurant.currency || "PKR",
            address: d.restaurant.address || "",
            phone: d.restaurant.phone || "",
            paymentQrUrl: d.restaurant.paymentQrUrl || "",
            paymentDetails: d.restaurant.paymentDetails || "",
            whatsappEnabled: Boolean(d.restaurant.whatsappEnabled),
            ownerWhatsappNumber: d.restaurant.ownerWhatsappNumber || "",
            webhookNewOrderUrl: d.restaurant.webhookNewOrderUrl || "",
            webhookClosingSummaryUrl: d.restaurant.webhookClosingSummaryUrl || "",
            webhookFeedbackUrl: d.restaurant.webhookFeedbackUrl || "",
          });
        }
        setLoading(false);
      });
  }, []);

  async function uploadQr(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (data.url) {
      setForm((f) => ({ ...f, paymentQrUrl: data.url }));
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    const res = await fetch("/api/dashboard/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (res.ok) {
      setSavedMsg("Settings saved successfully!");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">
            Restaurant Settings &amp; Automation
          </h1>
          <p className="text-sm text-stone-500">
            Direct payment QR, WhatsApp Business Cloud, and outbound webhooks
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          Save Settings
        </button>
      </div>

      {savedMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
          {savedMsg}
        </div>
      )}

      {/* Restaurant Profile */}
      <div className="bg-white p-6 rounded-2xl border border-stone-200 space-y-4">
        <h2 className="font-bold text-stone-900">Restaurant Profile</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Restaurant Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Currency
            </label>
            <input
              type="text"
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Direct-to-Restaurant Payment QR */}
      <div className="bg-white p-6 rounded-2xl border border-stone-200 space-y-4">
        <h2 className="font-bold text-stone-900">
          Direct Payments (Raast / JazzCash / Easypaisa / Bank QR)
        </h2>
        <p className="text-xs text-stone-500">
          Money goes directly to your restaurant account. Shown to guests when
          they tap &ldquo;Request Bill&rdquo;.
        </p>

        <div className="flex items-center gap-4">
          {form.paymentQrUrl && (
            <img
              src={form.paymentQrUrl}
              alt="Payment QR"
              className="w-24 h-24 rounded-xl border object-contain"
            />
          )}
          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs font-semibold cursor-pointer">
            <Upload className="w-4 h-4" />
            Upload Payment QR Image
            <input
              type="file"
              accept="image/*"
              onChange={uploadQr}
              className="hidden"
            />
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Account / Raast / Mobile Wallet Details
          </label>
          <textarea
            rows={3}
            value={form.paymentDetails}
            onChange={(e) =>
              setForm({ ...form, paymentDetails: e.target.value })
            }
            placeholder="Raast IBAN: PK00MEZN000000000000&#10;JazzCash / Easypaisa: 0300-1234567"
            className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
          />
        </div>
      </div>

      {/* WhatsApp & Webhook Automation */}
      <div className="bg-white p-6 rounded-2xl border border-stone-200 space-y-4">
        <h2 className="font-bold text-stone-900">
          WhatsApp &amp; Outbound Webhooks
        </h2>

        <label className="flex items-center gap-2.5 text-sm font-medium text-stone-800 cursor-pointer">
          <input
            type="checkbox"
            checked={form.whatsappEnabled}
            onChange={(e) =>
              setForm({ ...form, whatsappEnabled: e.target.checked })
            }
          />
          Enable Official Meta WhatsApp Cloud API Alerts
        </label>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Owner WhatsApp Number (with country code, e.g. 923001234567)
          </label>
          <input
            type="text"
            value={form.ownerWhatsappNumber}
            onChange={(e) =>
              setForm({ ...form, ownerWhatsappNumber: e.target.value })
            }
            className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Webhook URL: New Order Created
          </label>
          <input
            type="url"
            value={form.webhookNewOrderUrl}
            onChange={(e) =>
              setForm({ ...form, webhookNewOrderUrl: e.target.value })
            }
            placeholder="https://n8n.yourdomain.com/webhook/new-order"
            className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Webhook URL: Closing Day Summary
          </label>
          <input
            type="url"
            value={form.webhookClosingSummaryUrl}
            onChange={(e) =>
              setForm({ ...form, webhookClosingSummaryUrl: e.target.value })
            }
            placeholder="https://n8n.yourdomain.com/webhook/closing-summary"
            className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Webhook URL: Post-Meal Feedback (Opt-in Guests Only)
          </label>
          <input
            type="url"
            value={form.webhookFeedbackUrl}
            onChange={(e) =>
              setForm({ ...form, webhookFeedbackUrl: e.target.value })
            }
            placeholder="https://n8n.yourdomain.com/webhook/feedback"
            className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
          />
        </div>
      </div>
    </form>
  );
}
