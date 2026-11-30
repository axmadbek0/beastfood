import { prisma } from '../database/prisma.js';

export async function getSettings() {
  return prisma.restaurantSetting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      deliveryEnabled: true,
      pickupEnabled: true,
      pickupAddress: 'BeastFood filiali (Markaz)',
      deliveryFee: 10000,
      freeDeliveryAbove: 150000,
      openTime: '09:00',
      closeTime: '23:00',
      isPaused: false,
      pauseMessage: 'Hozircha restoran tanaffusda. Tez orada qaytamiz!',
    },
  });
}

export async function updateSettings(data) {
  const payload = {};
  if (data.deliveryEnabled !== undefined) payload.deliveryEnabled = Boolean(data.deliveryEnabled);
  if (data.pickupEnabled !== undefined) payload.pickupEnabled = Boolean(data.pickupEnabled);
  if (data.pickupAddress !== undefined) payload.pickupAddress = String(data.pickupAddress).trim();
  if (data.deliveryFee !== undefined) payload.deliveryFee = Math.max(0, Math.round(Number(data.deliveryFee)));
  if (data.freeDeliveryAbove !== undefined) {
    payload.freeDeliveryAbove =
      data.freeDeliveryAbove === null || data.freeDeliveryAbove === ''
        ? null
        : Math.max(0, Math.round(Number(data.freeDeliveryAbove)));
  }
  if (data.openTime !== undefined) payload.openTime = String(data.openTime).trim();
  if (data.closeTime !== undefined) payload.closeTime = String(data.closeTime).trim();
  if (data.isPaused !== undefined) payload.isPaused = Boolean(data.isPaused);
  if (data.pauseMessage !== undefined) payload.pauseMessage = String(data.pauseMessage).trim();

  return prisma.restaurantSetting.upsert({
    where: { id: 1 },
    update: payload,
    create: {
      id: 1,
      ...payload,
    },
  });
}

export function calculateDeliveryFee(itemsTotal, settings, fulfillmentType = 'DELIVERY') {
  if (fulfillmentType === 'PICKUP') return 0;
  if (!settings) return 0;
  if (settings.freeDeliveryAbove && itemsTotal >= settings.freeDeliveryAbove) {
    return 0;
  }
  return settings.deliveryFee || 0;
}
