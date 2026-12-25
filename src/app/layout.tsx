import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TableTap QR — Restaurant QR Ordering & Kitchen SaaS",
  description:
    "Multi-tenant Restaurant QR Ordering, Live Kitchen Display, Waiter Alerts, Direct Payments & WhatsApp Automation.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-stone-50 text-stone-900">{children}</body>
    </html>
  );
}
