import { env } from '../config/env.js';
import { ORDER_STATUS } from '../constants/orderStatus.js';
import { prisma } from '../database/prisma.js';
import { formatPrice, formatTashkentTime, normalizePhone } from '../utils/formatters.js';

/**
 * 1-MODUL: Birinchi buyurtma uchun summa limiti (completed_orders === 0).
 * Mijoz 1 ta buyurtmani DELIVERED qilib yakunlagach, cheklov avtomatik olib tashlanadi.
 */
export function checkFirstOrderLimit(
  completedOrders,
  totalAmount,
  maxAmount = env.MAX_FIRST_ORDER_AMOUNT
) {
  if (Number(completedOrders) > 0) {
    return { allowed: true, message: null };
  }

  if (Number(totalAmount) > maxAmount) {
    return {
      allowed: false,
      message:
        `⚠️ <b>Birinchi buyurtma limiti</b>\n\n` +
        `Xavfsizlik maqsadida birinchi buyurtma uchun maksimal summa <b>${formatPrice(maxAmount)}</b> etib belgilangan.\n` +
        `Sizning savatingiz: <b>${formatPrice(totalAmount)}</b>.\n\n` +
        `Iltimos, savatingizdagi taomlarni kamaytiring. Birinchi buyurtmangiz muvaffaqiyatli yetkazilgach, bu cheklov avtomatik olib tashlanadi! 🙏`,
    };
  }

  return { allowed: true, message: null };
}

/**
 * Kontakt egasi tekshiruvi: contact.user_id === ctx.from.id
 * Begona odamning telefon raqami bilan buyurtma berishni bloklaydi.
 */
export function validateContactOwnership(contact, senderTelegramId) {
  if (!contact || !contact.user_id || Number(contact.user_id) !== Number(senderTelegramId)) {
    return {
      valid: false,
      message:
        "⛔️ Begona telefon raqamini yuborish mumkin emas! Iltimos, faqat o'zingizning Telegram akkauntingizga bog'langan raqamni yuboring.",
    };
  }
  return { valid: true, message: null };
}

/**
 * 3-MODUL: Qora ro'yxat tekshiruvi (is_blocked === true YOKI blocked_phones jadvalida bor).
 */
export async function checkBlacklist(telegramId, rawPhone = null) {
  try {
    const user = telegramId
      ? await prisma.user.findUnique({ where: { telegramId: BigInt(telegramId) } })
      : null;

    if (user?.isBlocked) {
      return {
        blocked: true,
        reason: "⛔️ Kechirasiz, sizning akkauntingiz tizim tomonidan bloklangan. Buyurtma berish imkonsiz.",
      };
    }

    const phoneToCheck = normalizePhone(rawPhone || user?.phone);
    if (phoneToCheck) {
      const blockedPhone = await prisma.blockedPhone.findUnique({
        where: { phoneNumber: phoneToCheck },
      });

      if (blockedPhone) {
        return {
          blocked: true,
          reason: `⛔️ Kechirasiz, ushbu telefon raqami (${phoneToCheck}) qora ro'yxatga kiritilgan. Buyurtma berish imkonsiz.`,
        };
      }
    }

    return { blocked: false, reason: null, user };
  } catch (error) {
    console.error('[AntiFraud:checkBlacklist] Xatolik:', error);
    throw error;
  }
}

/**
 * Admin guruhida "🚫 Bloklash (Spam)" bosilganda:
 * 1. Buyurtmani CANCELLED ga o'tkazadi
 * 2. Foydalanuvchining canceled_orders sonini oshiradi va is_blocked = true qiladi
 * 3. Normallashtirilgan telefon raqamini blocked_phones jadvaliga qo'shadi
 */
export async function blockSpamOrder({ orderId, adminName }) {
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

    const updatedOrder = await tx.order.update({
      where: { id: existing.id },
      data: {
        status: ORDER_STATUS.CANCELLED,
        statusUpdatedBy: adminName,
        statusUpdatedAt: now,
        statusHistory: [
          ...currentHistory,
          { status: ORDER_STATUS.CANCELLED, adminName: `${adminName} (SPAM BLOK)`, time: timeStr },
        ],
      },
      include: { user: true },
    });

    await tx.user.update({
      where: { id: existing.userId },
      data: {
        canceledOrders: { increment: 1 },
        isBlocked: true,
      },
    });

    const normalized = normalizePhone(existing.phone) || existing.phone;
    if (normalized) {
      await tx.blockedPhone.upsert({
        where: { phoneNumber: normalized },
        update: {
          blockedByAdmin: adminName,
          blockedAt: now,
        },
        create: {
          phoneNumber: normalized,
          reason: `Spam buyurtma (${existing.orderNumber})`,
          blockedByAdmin: adminName,
        },
      });
    }

    return updatedOrder;
  });
}
