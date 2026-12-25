"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Star, CheckCircle2, Loader2 } from "lucide-react";

export default function GuestFeedbackPage() {
  const params = useParams<{ slug: string; orderId: string }>();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`/api/public/${params.slug}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: params.orderId,
          rating,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit feedback");
      } else {
        setSubmitted(true);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-orange-50/40 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-sm border border-stone-200 p-8 text-center">
        {submitted ? (
          <div className="py-6">
            <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-stone-900">
              Shukriya! Thank you
            </h1>
            <p className="text-stone-600 mt-2 text-sm">
              Your feedback helps us serve you better every day.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <span className="inline-block px-3 py-1 rounded-full bg-brand-100 text-brand-700 text-xs font-semibold mb-3">
              Post-Meal Feedback
            </span>
            <h1 className="text-2xl font-bold text-stone-900">
              How was your meal?
            </h1>
            <p className="text-sm text-stone-500 mt-1 mb-6">
              Tap a star to rate your experience today.
            </p>

            <div className="flex items-center justify-center gap-2 mb-6">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1.5 transition-transform hover:scale-110"
                  aria-label={`Rate ${star} stars`}
                >
                  <Star
                    className={`w-10 h-10 ${
                      star <= rating
                        ? "fill-amber-400 text-amber-400"
                        : "text-stone-300"
                    }`}
                  />
                </button>
              ))}
            </div>

            <textarea
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tell us what you loved or what we can improve (optional)..."
              className="w-full rounded-2xl border border-stone-300 p-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 mb-4"
            />

            {error && (
              <p className="text-sm text-red-600 mb-3">{error}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Submit Feedback
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
