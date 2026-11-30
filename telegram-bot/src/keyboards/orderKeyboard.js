import { InlineKeyboard, Keyboard } from 'grammy';
import { ORDER_STATUS, TERMINAL_STATUSES } from '../constants/orderStatus.js';

export const ORDER_BUTTONS = {
  SEND_PHONE: '📱 Raqamni yuborish',
  KEEP_OLD_PHONE: 'Eski raqamni qoldirish',
  FULFILLMENT_DELIVERY: '🛵 Kuryer orqali yetkazish',
  FULFILLMENT_PICKUP: '🏃 Borib olish (Olib ketish)',
  SEND_LOCATION: '📍 Lokatsiya yuborish',
  BACK: '⬅️ Orqaga',
  CANCEL: '❌ Bekor qilish',
};

export const PICKUP_TIME_OPTIONS = [
  '15 daqiqada',
  '30 daqiqada',
  '45 daqiqada',
  '1 soatda',
];

export function getPhoneKeyboard(hasSavedPhone = false) {
  const kb = new Keyboard().requestContact(ORDER_BUTTONS.SEND_PHONE);

  if (hasSavedPhone) {
    kb.row().text(ORDER_BUTTONS.KEEP_OLD_PHONE);
  }

  kb.row().text(ORDER_BUTTONS.CANCEL);
  return kb.resized().oneTime();
}

export function getFulfillmentKeyboard(deliveryEnabled = true, pickupEnabled = true) {
  const kb = new Keyboard();
  if (deliveryEnabled) {
    kb.text(ORDER_BUTTONS.FULFILLMENT_DELIVERY).row();
  }
  if (pickupEnabled || !deliveryEnabled) {
    kb.text(ORDER_BUTTONS.FULFILLMENT_PICKUP).row();
  }
  kb.text(ORDER_BUTTONS.BACK).text(ORDER_BUTTONS.CANCEL);
  return kb.resized().oneTime();
}

export function getPickupTimeKeyboard() {
  return new Keyboard()
    .text(PICKUP_TIME_OPTIONS[0])
    .text(PICKUP_TIME_OPTIONS[1])
    .row()
    .text(PICKUP_TIME_OPTIONS[2])
    .text(PICKUP_TIME_OPTIONS[3])
    .row()
    .text(ORDER_BUTTONS.BACK)
    .text(ORDER_BUTTONS.CANCEL)
    .resized()
    .oneTime();
}

export function getLocationKeyboard() {
  return new Keyboard()
    .requestLocation(ORDER_BUTTONS.SEND_LOCATION)
    .row()
    .text(ORDER_BUTTONS.BACK)
    .text(ORDER_BUTTONS.CANCEL)
    .resized()
    .oneTime();
}

export function getConfirmOrderKeyboard() {
  return new InlineKeyboard()
    .text('✅ Tasdiqlash', 'order:confirm')
    .text('❌ Bekor qilish', 'order:cancel');
}

export function getAdminOrderKeyboard(orderId, currentStatus) {
  if (TERMINAL_STATUSES.has(currentStatus)) {
    return undefined;
  }

  return new InlineKeyboard()
    .text('✅ Qabul qilish', `admin_status:${orderId}:${ORDER_STATUS.ACCEPTED}`)
    .text('🍳 Tayyorlanmoqda', `admin_status:${orderId}:${ORDER_STATUS.PREPARING}`)
    .row()
    .text("🛵 Yo'lda", `admin_status:${orderId}:${ORDER_STATUS.ON_THE_WAY}`)
    .text('🏁 Yetkazildi', `admin_status:${orderId}:${ORDER_STATUS.DELIVERED}`)
    .row()
    .text('❌ Bekor qilish', `admin_status:${orderId}:${ORDER_STATUS.CANCELLED}`)
    .text('🚫 Bloklash (Spam)', `admin_block:${orderId}`);
}
