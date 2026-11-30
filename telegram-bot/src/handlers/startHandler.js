import { Composer } from 'grammy';
import { env } from '../config/env.js';
import { FSM_STATES, STATUS_META } from '../constants/orderStatus.js';
import { createInitialSession } from '../database/sessionStorage.js';
import { getMainKeyboard, MAIN_BUTTONS } from '../keyboards/mainKeyboard.js';
import { getUserOrders } from '../services/orderService.js';
import { upsertTelegramUser } from '../services/userService.js';
import { escapeHtml, formatPrice, formatTashkentTime } from '../utils/formatters.js';

export const startHandler = new Composer();

startHandler.command('start', async (ctx) => {
  try {
    await upsertTelegramUser(ctx.from);
    ctx.session = createInitialSession();

    const firstName = escapeHtml(ctx.from?.first_name || "do'stim");
    await ctx.reply(
      [
        `Assalomu alaykum, <b>${firstName}</b>! 👋`,
        '<b>BeastFood</b> tezkor ovqat yetkazib berish xizmatiga xush kelibsiz! 🍔🚀',
        '',
        "Buyurtma berish uchun quyidagi <b>\"🍔 Menyu\"</b> tugmasini bosing.",
        "<i>Eslatma: To'lov faqat naqd pulda qabul qilinadi 💵</i>",
      ].join('\n'),
      {
        parse_mode: 'HTML',
        reply_markup: getMainKeyboard(),
      }
    );
  } catch (error) {
    console.error('[/start] Xatolik:', error);
    await ctx.reply("Xatolik yuz berdi. Iltimos, qaytadan /start bosing.");
  }
});

startHandler.hears(MAIN_BUTTONS.MY_ORDERS, async (ctx) => {
  try {
    ctx.session.step = FSM_STATES.IDLE;
    const orders = await getUserOrders(ctx.from.id, 10);

    if (orders.length === 0) {
      await ctx.reply(
        "Sizda hozircha buyurtmalar yo'q. 😊\n\nBirinchi buyurtmangizni berish uchun <b>\"🍔 Menyu\"</b> tugmasini bosing!",
        { parse_mode: 'HTML', reply_markup: getMainKeyboard() }
      );
      return;
    }

    const lines = ['📦 <b>Oxirgi buyurtmalaringiz:</b>', ''];
    for (const order of orders) {
      const statusLabel = STATUS_META[order.status]?.label || order.status;
      const itemsSummary = Array.isArray(order.items)
        ? order.items.map((i) => `${escapeHtml(i.name)} × ${i.quantity}`).join(', ')
        : 'Buyurtma';
      const typeLabel =
        order.fulfillmentType === 'PICKUP'
          ? `🏃 Borib olish${order.pickupTime ? ` (${escapeHtml(order.pickupTime)})` : ''}`
          : '🛵 Kuryer';

      lines.push(
        `🔹 <b>${escapeHtml(order.orderNumber)}</b> • ${statusLabel}`,
        `   ${typeLabel}`,
        `   🍽 ${itemsSummary}`,
        `   💰 ${formatPrice(order.totalAmount)} • 🕒 ${formatTashkentTime(new Date(order.createdAt), true)}`,
        ''
      );
    }

    await ctx.reply(lines.join('\n'), {
      parse_mode: 'HTML',
      reply_markup: getMainKeyboard(),
    });
  } catch (error) {
    console.error('[Buyurtmalarim] Xatolik:', error);
    await ctx.reply("Buyurtmalarni yuklashda xatolik yuz berdi. Birozdan so'ng qayta urinib ko'ring.");
  }
});

startHandler.hears(MAIN_BUTTONS.CONTACT, async (ctx) => {
  try {
    await ctx.reply(
      [
        '📞 <b>BeastFood Aloqa markazi</b>',
        '',
        `☎️ <b>Telefon:</b> ${escapeHtml(env.SUPPORT_PHONE)}`,
        `💬 <b>Telegram:</b> ${escapeHtml(env.SUPPORT_USERNAME)}`,
        `🕒 <b>Ish vaqti:</b> ${escapeHtml(env.WORK_HOURS)}`,
        '',
        "Savol yoki takliflaringiz bo'lsa, bemalol murojaat qiling! 😊",
      ].join('\n'),
      {
        parse_mode: 'HTML',
        reply_markup: getMainKeyboard(),
      }
    );
  } catch (error) {
    console.error('[Aloqa] Xatolik:', error);
    await ctx.reply("Aloqa ma'lumotlarini chiqarishda xatolik yuz berdi.");
  }
});
