import { prisma } from '../database/prisma.js';
import { ORDER_STATUS } from '../constants/orderStatus.js';

function getTashkentDateKey(date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tashkent',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function getShortDateLabel(dateKey) {
  const [, month, day] = dateKey.split('-');
  return `${day}.${month}`;
}

export async function getDashboardStats() {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const orders = await prisma.order.findMany({
    where: {
      createdAt: { gte: sevenDaysAgo },
      status: { not: ORDER_STATUS.CANCELLED },
    },
    orderBy: { createdAt: 'asc' },
  });

  const todayKey = getTashkentDateKey(now);
  let todayRevenue = 0;
  let todayOrders = 0;

  // Prepare last 7 days buckets in Tashkent timezone
  const dailyMap = new Map();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const key = getTashkentDateKey(d);
    dailyMap.set(key, {
      date: key,
      label: getShortDateLabel(key),
      revenue: 0,
      orders: 0,
    });
  }

  const topItemsMap = new Map();

  for (const order of orders) {
    const key = getTashkentDateKey(new Date(order.createdAt));

    if (key === todayKey) {
      todayRevenue += order.totalAmount;
      todayOrders += 1;
    }

    if (dailyMap.has(key)) {
      const bucket = dailyMap.get(key);
      bucket.revenue += order.totalAmount;
      bucket.orders += 1;
    }

    if (Array.isArray(order.items)) {
      for (const item of order.items) {
        const name = String(item.name || 'Nomaʼlum');
        const qty = Number(item.quantity) || 0;
        const price = Number(item.price) || 0;
        const prev = topItemsMap.get(name) || { name, quantity: 0, revenue: 0 };
        prev.quantity += qty;
        prev.revenue += qty * price;
        topItemsMap.set(name, prev);
      }
    }
  }

  const averageCheck = todayOrders > 0 ? Math.round(todayRevenue / todayOrders) : 0;

  const topDishes = Array.from(topItemsMap.values())
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);

  return {
    todayRevenue,
    todayOrders,
    averageCheck,
    last7Days: Array.from(dailyMap.values()),
    topDishes,
  };
}
