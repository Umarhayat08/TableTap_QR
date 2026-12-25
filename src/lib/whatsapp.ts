import type { Restaurant } from "@prisma/client";

export interface NewOrderWebhookPayload {
  event: "order.created";
  restaurantName: string;
  restaurantSlug: string;
  tableNumber: number;
  orderNumber: number;
  items: Array<{ name: string; quantity: number; unitPrice: number }>;
  total: number;
  currency: string;
  notes?: string | null;
  timestamp: string;
}

export interface ClosingSummaryWebhookPayload {
  event: "closing.summary";
  restaurantName: string;
  restaurantSlug: string;
  date: string;
  totalOrders: number;
  totalSales: number;
  currency: string;
  topDish: string | null;
  timestamp: string;
}

export interface FeedbackRequestWebhookPayload {
  event: "feedback.request";
  restaurantName: string;
  restaurantSlug: string;
  orderId: string;
  orderNumber: number;
  guestPhone: string;
  feedbackUrl: string;
  timestamp: string;
}

async function postWebhook(url: string, body: unknown): Promise<boolean> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch (err) {
    console.error(`[Webhook] Failed POST to ${url}:`, err);
    return false;
  }
}

/**
 * Official Meta WhatsApp Business Cloud API Adapter.
 * Uses environment variables:
 *   WHATSAPP_API_VERSION (default v21.0)
 *   WHATSAPP_PHONE_NUMBER_ID
 *   WHATSAPP_ACCESS_TOKEN
 */
export async function sendWhatsAppCloudMessage(params: {
  to: string;
  templateName: string;
  bodyParams: string[];
}): Promise<{ sent: boolean; reason?: string }> {
  const version = process.env.WHATSAPP_API_VERSION || "v21.0";
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

  if (!phoneNumberId || !accessToken) {
    console.info(
      `[WhatsApp Adapter] Skipped live send (credentials not configured). To=${params.to} Template=${params.templateName} Params=${JSON.stringify(params.bodyParams)}`
    );
    return { sent: false, reason: "WhatsApp Cloud API credentials not configured" };
  }

  const normalizedPhone = params.to.replace(/[^0-9]/g, "");
  if (!normalizedPhone) {
    return { sent: false, reason: "Invalid phone number" };
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/${version}/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: normalizedPhone,
          type: "template",
          template: {
            name: params.templateName,
            language: { code: "en" },
            components: [
              {
                type: "body",
                parameters: params.bodyParams.map((text) => ({
                  type: "text",
                  text,
                })),
              },
            ],
          },
        }),
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      console.error("[WhatsApp Adapter] API error:", errText);
      return { sent: false, reason: errText };
    }
    return { sent: true };
  } catch (err) {
    console.error("[WhatsApp Adapter] Network error:", err);
    return { sent: false, reason: String(err) };
  }
}

export async function dispatchNewOrderAutomation(
  restaurant: Restaurant,
  payload: Omit<NewOrderWebhookPayload, "event" | "timestamp">
) {
  const fullPayload: NewOrderWebhookPayload = {
    event: "order.created",
    ...payload,
    timestamp: new Date().toISOString(),
  };

  if (restaurant.webhookNewOrderUrl) {
    void postWebhook(restaurant.webhookNewOrderUrl, fullPayload);
  }

  if (restaurant.whatsappEnabled && restaurant.ownerWhatsappNumber) {
    const itemsText = payload.items
      .map((i) => `${i.quantity}x ${i.name}`)
      .join(", ");
    void sendWhatsAppCloudMessage({
      to: restaurant.ownerWhatsappNumber,
      templateName: process.env.WHATSAPP_TEMPLATE_NEW_ORDER || "new_order_alert",
      bodyParams: [
        String(payload.tableNumber),
        itemsText,
        `${payload.currency} ${payload.total}`,
      ],
    });
  }
}

export async function dispatchClosingSummaryAutomation(
  restaurant: Restaurant,
  payload: Omit<ClosingSummaryWebhookPayload, "event" | "timestamp">
) {
  const fullPayload: ClosingSummaryWebhookPayload = {
    event: "closing.summary",
    ...payload,
    timestamp: new Date().toISOString(),
  };

  let webhookOk = false;
  if (restaurant.webhookClosingSummaryUrl) {
    webhookOk = await postWebhook(restaurant.webhookClosingSummaryUrl, fullPayload);
  }

  let whatsappRes: { sent: boolean; reason?: string } = {
    sent: false,
    reason: "WhatsApp disabled or no owner number",
  };
  if (restaurant.whatsappEnabled && restaurant.ownerWhatsappNumber) {
    whatsappRes = await sendWhatsAppCloudMessage({
      to: restaurant.ownerWhatsappNumber,
      templateName:
        process.env.WHATSAPP_TEMPLATE_CLOSING_SUMMARY || "closing_day_summary",
      bodyParams: [
        restaurant.name,
        String(payload.totalOrders),
        `${payload.currency} ${payload.totalSales}`,
        payload.topDish || "N/A",
      ],
    });
  }

  return { webhookOk, whatsappRes, payload: fullPayload };
}

/**
 * Strictly enforces Playbook Rule:
 * Triggered ONLY if guest opted in (whatsappOptIn === true) AND provided a phone number.
 */
export async function dispatchFeedbackAutomation(
  restaurant: Restaurant,
  params: {
    orderId: string;
    orderNumber: number;
    guestPhone: string | null;
    whatsappOptIn: boolean;
  }
) {
  if (!params.whatsappOptIn || !params.guestPhone?.trim()) {
    return { skipped: true, reason: "Guest did not opt in or no phone provided" };
  }

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";
  const feedbackUrl = `${baseUrl}/r/${restaurant.slug}/feedback/${params.orderId}`;

  const payload: FeedbackRequestWebhookPayload = {
    event: "feedback.request",
    restaurantName: restaurant.name,
    restaurantSlug: restaurant.slug,
    orderId: params.orderId,
    orderNumber: params.orderNumber,
    guestPhone: params.guestPhone,
    feedbackUrl,
    timestamp: new Date().toISOString(),
  };

  if (restaurant.webhookFeedbackUrl) {
    void postWebhook(restaurant.webhookFeedbackUrl, payload);
  }

  if (restaurant.whatsappEnabled) {
    void sendWhatsAppCloudMessage({
      to: params.guestPhone,
      templateName:
        process.env.WHATSAPP_TEMPLATE_FEEDBACK || "post_meal_feedback",
      bodyParams: [restaurant.name, feedbackUrl],
    });
  }

  return { skipped: false, feedbackUrl };
}
