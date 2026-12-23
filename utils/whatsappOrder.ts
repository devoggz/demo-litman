import { formatPrice } from "./formatePrice";

export const WHATSAPP_NUMBER = "254747896429";

export type OrderLine = {
  id: string | number;
  title: string;
  slug?: string;
  price: number;
  quantity: number;
  options?: string;
};

// Records the order for the admin page, then opens the WhatsApp chat
export const sendWhatsAppOrder = (lines: OrderLine[]) => {
  const reference = `LT-${Array.from(
    crypto.getRandomValues(new Uint8Array(8)),
    (n) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n % 32],
  ).join("")}`;
  const total = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const one = lines.length === 1;

  let message = `*LITMAN TECHNOLOGIES*\n`;

  message += `_NEW ORDER ENQUIRY_\n\n`;
  message += `Hello! 👋\n\n`;
  message += `I'd like to place an order for the following ${one ? "product" : "products"}:\n\n`;

  for (const line of lines) {
    message += `*${line.title}*\n`;
    if (line.options) message += `Options: ${line.options}\n`;
    message += `Quantity: ${line.quantity}\n`;
    message += `Unit price: ${formatPrice(line.price)}\n`;
    if (line.slug)
      message += `${window.location.origin}/products/${line.slug}\n`;
    message += `\n`;
  }

  message += `*TOTAL: ${formatPrice(total)}*\n`;
  message += `Order ref: ${reference}\n\n`;
  message += `Thank you! 😊\n`;
  message += `Please confirm availability and guide me through the next steps to complete my order.`;

  // keepalive lets the request finish even if the page is left
  fetch("/api/orders", {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reference, items: lines }),
  }).catch(() => {});

  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

  // If the browser blocks the new tab, use this one
  if (!window.open(url, "_blank")) window.location.href = url;
};
