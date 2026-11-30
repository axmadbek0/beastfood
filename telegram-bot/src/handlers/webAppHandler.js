import { Composer } from 'grammy';
import { FSM_STATES } from '../constants/orderStatus.js';
import { getPhoneKeyboard } from '../keyboards/orderKeyboard.js';
import { checkBlacklist, checkFirstOrderLimit } from '../services/antifraud.js';
import { findUserByTelegramId, upsertTelegramUser } from '../services/userService.js';
import { escapeHtml, parseMiniAppCart } from '../utils/formatters.js';

export const webAppHandler = new Composer();

/**
 * Shared checkout initializer used by both Telegram web_app_data and HTTP API webhook.
 */
export async function beginOrderCheckout({ telegramId, rawCart, api, session }) {
  const cart = parseMiniAppCart(rawCart);

  // 3-MODUL: Qora ro'yxat tekshiruvi (is_blocked yoki blocked_phones)
  const blacklistStatus = await checkBlacklist(telegramId);
  if (blacklistStatus.blocked) {
    session.step = FSM_STATES.IDLE;
    await api.sendMessage(Number(telegramId), blacklistStatus.reason, { parse_mode: 'HTML' });
    return null;
  }

  const existingUser = blacklistStatus.user || (await findUserByTelegramId(telegramId));

  // 1-MODUL: Birinchi buyurtma summasi limiti (completed_orders === 0)
  const limitCheck = checkFirstOrderLimit(existingUser?.completedOrders ?? 0, cart.totalAmount);
  if (!limitCheck.allowed) {
    session.step = FSM_STATES.IDLE;
    await api.sendMessage(Number(telegramId), limitCheck.message, { parse_mode: 'HTML' });
    return null;
  }

  const savedPhone = existingUser?.phone || null;

  session.step = FSM_STATES.ASK_PHONE;
  session.cart = cart;
  session.phone = null;
  session.location = null;

  const lines = [
    '🛒 <b>Savat qabul qilindi!</b>',
    '',
    'Buyurtmani rasmiylashtirish uchun telefon raqamingizni yuboring.',
    "Pastdagi <b>\"📱 Raqamni yuborish\"</b> tugmasini bosing.",
  ];

  if (savedPhone) {
    lines.push(
      '',
      `Oldingi raqamingiz: <b>${escapeHtml(savedPhone)}</b> — uni qoldirish uchun <b>"Eski raqamni qoldirish"</b> tugmasini bosishingiz mumkin.`
    );
  }

  await api.sendMessage(Number(telegramId), lines.join('\n'), {
    parse_mode: 'HTML',
    reply_markup: getPhoneKeyboard(Boolean(savedPhone)),
  });

  return cart;
}

webAppHandler.on('message:web_app_data', async (ctx) => {
  try {
    await upsertTelegramUser(ctx.from);
    const rawData = ctx.message.web_app_data?.data;

    await beginOrderCheckout({
      telegramId: ctx.from.id,
      rawCart: rawData,
      api: ctx.api,
      session: ctx.session,
    });
  } catch (error) {
    console.error('[web_app_data] Xatolik:', error);
    await ctx.reply(
      error.message || "Mini App ma'lumotlarini o'qishda xatolik yuz berdi. Iltimos, qaytadan urinib ko'ring."
    );
  }
});
