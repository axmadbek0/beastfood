import { STATUS_META } from '../constants/orderStatus.js';

/**
 * Escapes HTML special characters for Telegram HTML parse_mode.
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Formats integer sum into readable UZS format: 45 000 so'm
 */
export function formatPrice(amount) {
  const num = Math.round(Number(amount) || 0);
  const formatted = num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${formatted} so'm`;
}

/**
 * Formats a Date into Tashkent (UTC+5) HH:MM or DD.MM.YYYY HH:MM.
 */
export function formatTashkentTime(date = new Date(), includeDate = false) {
  const options = {
    timeZone: 'Asia/Tashkent',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  };

  if (includeDate) {
    options.day = '2-digit';
    options.month = '2-digit';
    options.year = 'numeric';
  }

  return new Intl.DateTimeFormat('uz-UZ', options).format(date);
}

/**
 * Validates and normalizes phone numbers (Uzbekistan +998... or general 9-15 digits).
 */
export function normalizePhone(rawPhone) {
  if (!rawPhone) return null;
  const digits = String(rawPhone).replace(/[^\d+]/g, '');

  if (/^\+998\d{9}$/.test(digits)) {
    return digits;
  }
  if (/^998\d{9}$/.test(digits)) {
    return `+${digits}`;
  }
  if (/^\d{9}$/.test(digits)) {
    return `+998${digits}`;
  }
  if (/^\+\d{9,15}$/.test(digits)) {
    return digits;
  }
  return null;
}

/**
 * Parses and normalizes Mini App cart payload.
 * Supports:
 * - { items: [{ name, price, quantity }], totalPrice? }
 * - { items: [{ title, price, qty }] }
 * - { orderId, items?, totalPrice? }
 */
export function parseMiniAppCart(rawPayload) {
  const data = typeof rawPayload === 'string' ? JSON.parse(rawPayload) : rawPayload;
  if (!data || typeof data !== 'object') {
    throw new Error("Mini App ma'lumoti noto'g'ri formatda");
  }

  const rawItems = Array.isArray(data.items) ? data.items : [];
  const items = rawItems
    .map((item) => {
      const name = String(item.name || item.title || '').trim();
      const quantity = Number(item.quantity ?? item.qty ?? 1);
      const price = Number(item.price ?? 0);

      if (!name || !Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(price) || price < 0) {
        return null;
      }

      return {
        name,
        quantity: Math.round(quantity),
        price: Math.round(price),
      };
    })
    .filter(Boolean);

  if (items.length === 0 && !data.orderId) {
    throw new Error("Savat bo'sh! Iltimos, avval taom tanlang.");
  }

  const calculatedTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalAmount =
    Number.isFinite(Number(data.totalPrice)) && Number(data.totalPrice) > 0
      ? Math.round(Number(data.totalPrice))
      : calculatedTotal;

  return {
    externalOrderId: data.orderId ? String(data.orderId) : null,
    fulfillmentType: data.fulfillmentType === 'PICKUP' ? 'PICKUP' : null,
    pickupTime: data.pickupTime ? String(data.pickupTime).trim() : null,
    items,
    totalAmount,
  };
}

/**
 * Formats location object ({ addressText, latitude, longitude }) for display.
 */
export function formatLocationDisplay(location) {
  if (!location) return "Ko'rsatilmagan";

  const parts = [];
  if (location.addressText) {
    parts.push(escapeHtml(location.addressText));
  }
  if (location.apartmentDetails) {
    parts.push(`🏢 ${escapeHtml(location.apartmentDetails)}`);
  }
  if (location.latitude != null && location.longitude != null) {
    const lat = Number(location.latitude).toFixed(6);
    const lon = Number(location.longitude).toFixed(6);
    parts.push(`<a href="https://maps.google.com/?q=${lat},${lon}">📍 Xaritada ko'rish (${lat}, ${lon})</a>`);
  }
  return parts.join('\n') || "Ko'rsatilmagan";
}

/**
 * Builds the item lines for receipt and admin group messages.
 */
export function formatItemsList(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return "• Buyurtma tarkibi ilovadan yuborilgan";
  }

  return items
    .map((item, idx) => {
      const lineTotal = item.price * item.quantity;
      return `${idx + 1}. <b>${escapeHtml(item.name)}</b> × ${item.quantity} = ${formatPrice(lineTotal)}`;
    })
    .join('\n');
}

/**
 * Builds the CONFIRM_ORDER receipt message for the customer.
 */
export function buildOrderReceiptText({
  cart,
  phone,
  location,
  fulfillmentType = 'DELIVERY',
  pickupTime = null,
  deliveryFee = 0,
}) {
  const itemsText = formatItemsList(cart.items);
  const isPickup = fulfillmentType === 'PICKUP';
  const grandTotal = (cart.totalAmount || 0) + (isPickup ? 0 : deliveryFee);

  const lines = [
    '🧾 <b>Buyurtma cheki</b>',
    '',
    itemsText,
    '',
  ];

  if (!isPickup && deliveryFee > 0) {
    lines.push(`🚚 <b>Yetkazib berish:</b> ${formatPrice(deliveryFee)}`);
  }

  lines.push(
    `💰 <b>Jami summa:</b> ${formatPrice(grandTotal)}`,
    "💵 <b>To'lov turi:</b> Naqd pul",
    `📞 <b>Telefon:</b> ${escapeHtml(phone)}`,
    isPickup
      ? `🏃 <b>Olish usuli:</b> Borib olish (Vaqt: <b>${escapeHtml(pickupTime || 'Tez orada')}</b>)`
      : `🛵 <b>Olish usuli:</b> Kuryer orqali`,
    isPickup
      ? `📍 <b>Filial:</b> ${escapeHtml(location?.addressText || 'BeastFood filiali')}`
      : `📍 <b>Manzil:</b> ${formatLocationDisplay(location)}`,
    '',
    'Hammasi to‘g‘ri bo‘lsa, <b>"✅ Tasdiqlash"</b> tugmasini bosing 👇'
  );

  return lines.join('\n');
}

/**
 * Builds the admin group order message, including status history log.
 */
export function buildAdminOrderText(order) {
  const statusMeta = STATUS_META[order.status] || { label: order.status };
  const customerName = [order.user?.firstName, order.user?.lastName].filter(Boolean).join(' ') || 'Mijoz';
  const usernamePart = order.user?.username ? ` (@${escapeHtml(order.user.username)})` : '';
  const isPickup = order.fulfillmentType === 'PICKUP';

  const locationText = formatLocationDisplay({
    addressText: order.addressText,
    apartmentDetails: order.apartmentDetails,
    latitude: order.latitude,
    longitude: order.longitude,
  });

  const lines = [
    `🍔 <b>Yangi buyurtma: ${escapeHtml(order.orderNumber)}</b>`,
    `📌 <b>Holat:</b> ${statusMeta.label}`,
    isPickup
      ? `🏃 <b>Turi:</b> Olib ketish (Borish vaqti: <b>${escapeHtml(order.pickupTime || 'Ko‘rsatilmagan')}</b>)`
      : '🛵 <b>Turi:</b> Kuryer orqali yetkazish',
    '',
    `👤 <b>Mijoz:</b> ${escapeHtml(customerName)}${usernamePart}`,
    `📞 <b>Telefon:</b> ${escapeHtml(order.phone)}`,
    `📍 <b>Manzil:</b> ${locationText}`,
    '',
    '<b>Taomlar:</b>',
    formatItemsList(order.items),
    '',
    `💰 <b>Jami:</b> ${formatPrice(order.totalAmount)}`,
    "💵 <b>To'lov turi:</b> Naqd pul",
    `🕒 <b>Yaratilgan vaqt:</b> ${formatTashkentTime(new Date(order.createdAt), true)}`,
  ];

  const history = Array.isArray(order.statusHistory) ? order.statusHistory : [];
  if (history.length > 0) {
    lines.push('', '<b>📋 Harakatlar tarixi:</b>');
    for (const entry of history) {
      const meta = STATUS_META[entry.status]?.label || entry.status;
      lines.push(`• ${meta} — ${escapeHtml(entry.adminName)} (${escapeHtml(entry.time)})`);
    }
  }

  return lines.join('\n');
}
