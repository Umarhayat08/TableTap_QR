import QRCode from "qrcode";

export function getTableMenuUrl(slug: string, tableNumber: number): string {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";
  return `${baseUrl}/r/${slug}/table/${tableNumber}`;
}

export async function generateQrSvg(url: string): Promise<string> {
  return QRCode.toString(url, {
    type: "svg",
    margin: 2,
    width: 280,
    color: {
      dark: "#1c1917",
      light: "#ffffff",
    },
  });
}

export async function generateQrDataUrl(url: string): Promise<string> {
  return QRCode.toDataURL(url, {
    margin: 2,
    width: 400,
    color: {
      dark: "#1c1917",
      light: "#ffffff",
    },
  });
}
