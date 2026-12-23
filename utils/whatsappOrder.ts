import { formatPrice } from "./formatePrice";

export const openWhatsAppOrder = (
  productTitle: string,
  productPrice: number,
  productSlug: string,
  quantity: number = 1,
  selectedColor?: string,
  selectedSize?: string,
  sku?: string,
  phoneNumber: string = "254747896429",
) => {
  const productUrl = `${window.location.origin}/products/${productSlug}`;
  const totalPrice = productPrice * quantity;

  // Clean, modern WhatsApp order message
  let message = `*LITMAN TECHNOLOGIES*\n`;
  message += `_NEW ORDER ENQUIRY_\n\n`;

  message += `Hello! 👋\n\n`;
  message += `I'd like to place an order for the following product:\n\n`;

  // Product information
  message += `*${productTitle}*\n\n`;

  // Order details
  message += `*ORDER DETAILS*\n`;

  if (sku) {
    message += `SKU: ${sku}\n`;
  }

  if (selectedColor) {
    message += `Color: ${selectedColor}\n`;
  }

  if (selectedSize) {
    message += `Size: ${selectedSize}\n`;
  }

  message += `Quantity: ${quantity}\n\n`;

  // Order summary
  message += `*ORDER SUMMARY*\n`;
  message += `Unit price: ${formatPrice(productPrice)}\n\n`;
  message += `*TOTAL: ${formatPrice(totalPrice)}*\n\n`;

  // Product link
  message += `*PRODUCT LINK*\n`;
  message += `${productUrl}\n\n`;

  // Closing message
  message += `Thank you! 😊\n`;
  message += `Please confirm availability and guide me through the next steps to complete my order.`;

  // Encode message for WhatsApp
  const encodedMessage = encodeURIComponent(message);
  const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;

  // Open WhatsApp
  window.open(whatsappUrl, "_blank");
};
