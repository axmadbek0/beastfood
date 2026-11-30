import { Composer } from 'grammy';
import { getCustomerStatusMessage, STATUS_META } from '../constants/orderStatus.js';
import { getAdminOrderKeyboard } from '../keyboards/orderKeyboard.js';
import { blockSpamOrder } from '../services/antifraud.js';
import { getOrderById, updateOrderStatus } from '../services/orderService.js';
import { buildAdminOrderText, escapeHtml } from '../utils/formatters.js';

export const adminHandler = new Composer();

const ADMIN_CALLBACK_REGEX =
  /^admin_status:(\d+):(ACCEPTED|PREPARING|ON_THE_WAY|DELIVERED|CANCELLED)$/;
const ADMIN_BLOCK_REGEX = /^admin_block:(\d+)$/;

function formatAdminName(from) {
  if (!from) return 'Admin';
  if (from.username) return `@${from.username}`;
  return [from.first_name, from.last_name].filter(Boolean).join(' ') || `ID:${from.id}`;
}

adminHandler.callbackQuery(ADMIN_CALLBACK_REGEX, async (ctx) => {
  try {
    const match = ctx.match;
    const orderId = Number(match[1]);
    const newStatus = match[2];

    const existing = await getOrderById(orderId);
    if (!existing) {
      await ctx.answerCallbackQuery({ text: 'Buyurtma topilmadi!', show_alert: true });
      return;
    }

    if (existing.status === newStatus) {
      await ctx.answerCallbackQuery({ text: 'Bu holat allaqachon belgilangan' });
      return;
    }

    const adminName = formatAdminName(ctx.from);
    const updatedOrder = await updateOrderStatus({
      orderId,
      status: newStatus,
      adminName,
    });

    const updatedText = buildAdminOrderText(updatedOrder);
    const updatedKeyboard = getAdminOrderKeyboard(updatedOrder.id, updatedOrder.status);

    await ctx.editMessageText(updatedText, {
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      reply_markup: updatedKeyboard,
    });

    const statusMeta = STATUS_META[newStatus];
    await ctx.answerCallbackQuery({
      text: `${statusMeta?.shortLabel || newStatus} belgilandi`,
    });

    // Notify customer automatically (responsive to DELIVERY vs PICKUP)
    const customerMsg = getCustomerStatusMessage(
      newStatus,
      updatedOrder.fulfillmentType,
      updatedOrder.pickupTime
    );
    if (updatedOrder.user?.telegramId && customerMsg) {
      try {
        await ctx.api.sendMessage(
          Number(updatedOrder.user.telegramId),
          [
            `📦 <b>Buyurtma ${escapeHtml(updatedOrder.orderNumber)}</b>`,
            '',
            customerMsg,
          ].join('\n'),
          { parse_mode: 'HTML' }
        );
      } catch (notifyErr) {
        console.error(
          `[AdminHandler] Mijozga xabar yuborib bo'lmadi (${updatedOrder.orderNumber}):`,
          notifyErr.message
        );
      }
    }
  } catch (error) {
    console.error('[adminHandler] Xatolik:', error);
    await ctx.answerCallbackQuery({
      text: 'Statusni yangilashda xatolik yuz berdi',
      show_alert: true,
    });
  }
});

// 3-MODUL: Admin guruhidagi "🚫 Bloklash (Spam)" tugmasi
adminHandler.callbackQuery(ADMIN_BLOCK_REGEX, async (ctx) => {
  try {
    const orderId = Number(ctx.match[1]);
    const adminName = formatAdminName(ctx.from);

    const updatedOrder = await blockSpamOrder({ orderId, adminName });
    const updatedText =
      buildAdminOrderText(updatedOrder) +
      `\n\n🚫 <b>SPAM DEB BLOKLANDI</b> (${escapeHtml(updatedOrder.phone)} qora ro'yxatga qo'shildi)`;

    await ctx.editMessageText(updatedText, {
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    });

    await ctx.answerCallbackQuery({
      text: 'Mijoz va uning telefon raqami bloklandi!',
      show_alert: true,
    });

    if (updatedOrder.user?.telegramId) {
      try {
        await ctx.api.sendMessage(
          Number(updatedOrder.user.telegramId),
          `⛔️ Buyurtmangiz (${escapeHtml(updatedOrder.orderNumber)}) spam sifatida bekor qilindi va telefon raqamingiz qora ro'yxatga kiritildi.`,
          { parse_mode: 'HTML' }
        );
      } catch (notifyErr) {
        console.error('[admin_block] Mijozga xabar yuborib bo‘lmadi:', notifyErr.message);
      }
    }
  } catch (error) {
    console.error('[admin_block] Xatolik:', error);
    await ctx.answerCallbackQuery({
      text: 'Bloklashda xatolik yuz berdi',
      show_alert: true,
    });
  }
});
