import { prisma } from '../database/prisma.js';
import { ORDER_STATUS } from '../constants/orderStatus.js';
import { formatTashkentTime } from '../utils/formatters.js';

/**
 * Generates sequential order numbers starting at #BF-101 atomically.
 */
async function generateNextOrderNumber(tx) {
  const counter = await tx.orderCounter.upsert({
    where: { id: 1 },
    update: { lastNumber: { increment: 1 } },
    create: { id: 1, lastNumber: 101 },
  });

  return `#BF-${counter.lastNumber}`;
}

/**
 * Creates a new CASH order with status="NEW" and unique #BF-101+ number,
 * and saves the customer's phone number for future orders.
 */
export async function createOrder({
  telegramId,
  items,
  totalAmount,
  deliveryFee = 0,
  fulfillmentType = 'DELIVERY',
  pickupTime = null,
  phone,
  location,
}) {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.upsert({
      where: { telegramId: BigInt(telegramId) },
      update: { phone },
      create: {
        telegramId: BigInt(telegramId),
        phone,
      },
    });

    const orderNumber = await generateNextOrderNumber(tx);

    return tx.order.create({
      data: {
        orderNumber,
        userId: user.id,
        items,
        totalAmount,
        deliveryFee,
        fulfillmentType,
        pickupTime,
        paymentMethod: 'CASH',
        phone,
        addressText: location?.addressText ?? null,
        apartmentDetails: location?.apartmentDetails ?? null,
        latitude: location?.latitude ?? null,
        longitude: location?.longitude ?? null,
        status: ORDER_STATUS.NEW,
        statusHistory: [],
      },
      include: { user: true },
    });
  });
}

export async function setOrderAdminMessageId(orderId, adminMessageId) {
  return prisma.order.update({
    where: { id: orderId },
    data: { adminMessageId },
  });
}

export async function getUserOrders(telegramId, limit = 10) {
  const user = await prisma.user.findUnique({
    where: { telegramId: BigInt(telegramId) },
  });

  if (!user) return [];

  return prisma.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
}

export async function getOrderById(orderId) {
  return prisma.order.findUnique({
    where: { id: Number(orderId) },
    include: { user: true },
  });
}

export function serializeOrder(order) {
  if (!order) return null;
  return {
    ...order,
    user: order.user
      ? {
          ...order.user,
          telegramId: order.user.telegramId ? order.user.telegramId.toString() : null,
        }
      : null,
  };
}

export async function getAllOrders({ limit = 100 } = {}) {
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: { user: true },
  });
  return orders.map(serializeOrder);
}

/**
 * Updates order status, appends audit entry, and updates user trust counters
 * (completed_orders on DELIVERED, canceled_orders on CANCELLED).
 */
export async function updateOrderStatus({ orderId, status, adminName }) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({
      where: { id: Number(orderId) },
      include: { user: true },
    });

    if (!existing) {
      throw new Error(`Buyurtma topilmadi (#${orderId})`);
    }

    const now = new Date();
    const timeStr = formatTashkentTime(now, false);
    const currentHistory = Array.isArray(existing.statusHistory) ? existing.statusHistory : [];

    const updatedHistory = [
      ...currentHistory,
      {
        status,
        adminName,
        time: timeStr,
      },
    ];

    if (status === ORDER_STATUS.DELIVERED && existing.status !== ORDER_STATUS.DELIVERED) {
      await tx.user.update({
        where: { id: existing.userId },
        data: { completedOrders: { increment: 1 } },
      });
    } else if (status === ORDER_STATUS.CANCELLED && existing.status !== ORDER_STATUS.CANCELLED) {
      await tx.user.update({
        where: { id: existing.userId },
        data: { canceledOrders: { increment: 1 } },
      });
    }

    return tx.order.update({
      where: { id: existing.id },
      data: {
        status,
        statusUpdatedBy: adminName,
        statusUpdatedAt: now,
        statusHistory: updatedHistory,
      },
      include: { user: true },
    });
  });
}
