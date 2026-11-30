export const FSM_STATES = {
  IDLE: 'IDLE',
  ASK_PHONE: 'ASK_PHONE',
  ASK_FULFILLMENT: 'ASK_FULFILLMENT',
  ASK_PICKUP_TIME: 'ASK_PICKUP_TIME',
  ASK_LOCATION: 'ASK_LOCATION',
  ASK_APARTMENT: 'ASK_APARTMENT',
  CONFIRM_ORDER: 'CONFIRM_ORDER',
};

export const ORDER_STATUS = {
  NEW: 'NEW',
  ACCEPTED: 'ACCEPTED',
  PREPARING: 'PREPARING',
  ON_THE_WAY: 'ON_THE_WAY',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
};

export const STATUS_META = {
  [ORDER_STATUS.NEW]: {
    label: '🆕 Yangi buyurtma',
    shortLabel: 'Yangi',
    customerMessage: 'Buyurtmangiz qabul qilish uchun operatorga yuborildi.',
  },
  [ORDER_STATUS.ACCEPTED]: {
    label: '✅ Qabul qilindi',
    shortLabel: 'Qabul qilish',
    customerMessage: '✅ Buyurtmangiz qabul qilindi! Tez orada tayyorlashni boshlaymiz.',
  },
  [ORDER_STATUS.PREPARING]: {
    label: '🍳 Tayyorlanmoqda',
    shortLabel: 'Tayyorlanmoqda',
    customerMessage: '🍳 Oshpazlarimiz buyurtmangizni mazali qilib tayyorlamoqda!',
  },
  [ORDER_STATUS.ON_THE_WAY]: {
    label: "🛵 Yo'lda",
    shortLabel: "Yo'lda",
    customerMessage: "🛵 Kuryerimiz buyurtmangizni olib yo'lga chiqdi! Tez orada yetib boradi.",
  },
  [ORDER_STATUS.DELIVERED]: {
    label: '🏁 Yetkazildi',
    shortLabel: 'Yetkazildi',
    customerMessage: '🏁 Buyurtmangiz yetkazib berildi! Yoqimli ishtaha tilaymiz, BeastFoodni tanlaganingiz uchun rahmat! 🍔',
  },
  [ORDER_STATUS.CANCELLED]: {
    label: '❌ Bekor qilindi',
    shortLabel: 'Bekor qilish',
    customerMessage: "❌ Afsuski, buyurtmangiz bekor qilindi. Savollar bo'lsa aloqa bo'limiga murojaat qiling.",
  },
};

export const TERMINAL_STATUSES = new Set([
  ORDER_STATUS.DELIVERED,
  ORDER_STATUS.CANCELLED,
]);

export function getCustomerStatusMessage(status, fulfillmentType = 'DELIVERY', pickupTime = null) {
  if (fulfillmentType === 'PICKUP') {
    const timeNote = pickupTime ? ` (${pickupTime})` : '';
    if (status === ORDER_STATUS.ON_THE_WAY) {
      return `🛍 Buyurtmangiz tayyor! Filialimizdan olib ketishingiz mumkin${timeNote}.`;
    }
    if (status === ORDER_STATUS.DELIVERED) {
      return '🏁 Buyurtmangiz topshirildi! Yoqimli ishtaha tilaymiz, BeastFoodni tanlaganingiz uchun rahmat! 🍔';
    }
  }
  return STATUS_META[status]?.customerMessage || '';
}
