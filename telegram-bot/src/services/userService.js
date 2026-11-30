import { prisma } from '../database/prisma.js';

export async function upsertTelegramUser(from) {
  if (!from?.id) {
    throw new Error('Telegram foydalanuvchi maʼlumotlari topilmadi');
  }

  const telegramId = BigInt(from.id);

  return prisma.user.upsert({
    where: { telegramId },
    update: {
      firstName: from.first_name ?? null,
      lastName: from.last_name ?? null,
      username: from.username ?? null,
    },
    create: {
      telegramId,
      firstName: from.first_name ?? null,
      lastName: from.last_name ?? null,
      username: from.username ?? null,
    },
  });
}

export async function findUserByTelegramId(telegramId) {
  return prisma.user.findUnique({
    where: { telegramId: BigInt(telegramId) },
  });
}

export async function updateUserPhone(telegramId, phone) {
  return prisma.user.update({
    where: { telegramId: BigInt(telegramId) },
    data: { phone },
  });
}
