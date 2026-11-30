import { Composer } from 'grammy';
import { env } from '../config/env.js';
import { FSM_STATES } from '../constants/orderStatus.js';
import { createInitialSession } from '../database/sessionStorage.js';
import { getMainKeyboard } from '../keyboards/mainKeyboard.js';
import {
  getAdminOrderKeyboard,
  getConfirmOrderKeyboard,
  getFulfillmentKeyboard,
  getLocationKeyboard,
  getPhoneKeyboard,
  getPickupTimeKeyboard,
  ORDER_BUTTONS,
} from '../keyboards/orderKeyboard.js';
import {
  checkBlacklist,
  checkFirstOrderLimit,
  validateContactOwnership,
} from '../services/antifraud.js';
import { createOrder, setOrderAdminMessageId } from '../services/orderService.js';
import { calculateDeliveryFee, getSettings } from '../services/settingsService.js';
import { findUserByTelegramId } from '../services/userService.js';
import {
  buildAdminOrderText,
  buildOrderReceiptText,
  escapeHtml,
  formatPrice,
  normalizePhone,
} from '../utils/formatters.js';
import { checkDeliveryRadius } from '../utils/geo.js';

export const orderFlowHandler = new Composer();

async function getSafeSettings() {
  try {
    return await getSettings();
  } catch {
    return {
      deliveryEnabled: true,
      pickupEnabled: true,
      pickupAddress: 'BeastFood filiali (Markaz)',
      deliveryFee: 10000,
      freeDeliveryAbove: 150000,
    };
  }
}

async function promptNextAfterPhone(ctx) {
  const settings = await getSafeSettings();
  const cart = ctx.session.cart;

  if (cart?.fulfillmentType === 'PICKUP' && cart?.pickupTime) {
    ctx.session.fulfillmentType = 'PICKUP';
    ctx.session.pickupTime = cart.pickupTime;
    ctx.session.location = {
      addressText: settings.pickupAddress || 'BeastFood filiali',
      apartmentDetails: null,
      latitude: null,
      longitude: null,
    };
    await showOrderConfirmation(ctx);
    return;
  }

  if (!settings.deliveryEnabled) {
    ctx.session.fulfillmentType = 'PICKUP';
    await promptForPickupTime(
      ctx,
      "ℹ️ Hozircha kuryer orqali yetkazib berish vaqtincha o'chirilgan. Buyurtmani filialimizdan olib ketishingiz mumkin."
    );
    return;
  }

  ctx.session.step = FSM_STATES.ASK_FULFILLMENT;
  const feeText =
    settings.deliveryFee > 0
      ? `Yetkazib berish narxi: <b>${formatPrice(settings.deliveryFee)}</b>`
      : 'Yetkazib berish: <b>Bepul</b>';

  await ctx.reply(
    [
      '🚚 <b>Buyurtmani qanday qabul qilasiz?</b>',
      '',
      `• 🛵 <b>Kuryer orqali</b> (${feeText})`,
      `• 🏃 <b>Borib olish</b> (${escapeHtml(settings.pickupAddress || 'Filialdan')})`,
    ].join('\n'),
    {
      parse_mode: 'HTML',
      reply_markup: getFulfillmentKeyboard(settings.deliveryEnabled, settings.pickupEnabled),
    }
  );
}

async function promptForPickupTime(ctx, extraNote = '') {
  ctx.session.step = FSM_STATES.ASK_PICKUP_TIME;
  const lines = [];
  if (extraNote) {
    lines.push(extraNote, '');
  }
  lines.push(
    '🕒 <b>Soat nechchida borib olasiz?</b>',
    '',
    'Tayyor variantlardan birini tanlang yoki aniq vaqtni yozib yuboring (masalan: <code>21:30</code>):'
  );

  await ctx.reply(lines.join('\n'), {
    parse_mode: 'HTML',
    reply_markup: getPickupTimeKeyboard(),
  });
}

async function promptForLocation(ctx) {
  ctx.session.step = FSM_STATES.ASK_LOCATION;
  await ctx.reply(
    [
      '📍 <b>Yetkazib berish manzilini GPS lokatsiya orqali yuboring</b>',
      '',
      "Pastdagi <b>\"📍 Lokatsiya yuborish\"</b> tugmasini bosing.",
      "<i>Eslatma: Matn ko'rinishida manzil yozish qabul qilinmaydi.</i>",
    ].join('\n'),
    {
      parse_mode: 'HTML',
      reply_markup: getLocationKeyboard(),
    }
  );
}

async function promptForApartmentDetails(ctx, distanceKm) {
  ctx.session.step = FSM_STATES.ASK_APARTMENT;
  await ctx.reply(
    [
      `✅ Lokatsiya qabul qilindi (filialdan <b>${distanceKm.toFixed(1)} km</b>).`,
      '',
      '🏢 Endi <b>uy/xonadon raqami, podyezd va qavat</b> maʼlumotini yozib yuboring:',
      '<i>Masalan: 12-uy, 2-podyezd, 4-qavat, 45-xonadon</i>',
    ].join('\n'),
    {
      parse_mode: 'HTML',
      reply_markup: { remove_keyboard: true },
    }
  );
}

async function showOrderConfirmation(ctx) {
  ctx.session.step = FSM_STATES.CONFIRM_ORDER;
  const settings = await getSafeSettings();
  const fulfillmentType = ctx.session.fulfillmentType || 'DELIVERY';
  const deliveryFee = calculateDeliveryFee(
    ctx.session.cart?.totalAmount || 0,
    settings,
    fulfillmentType
  );

  const receiptText = buildOrderReceiptText({
    cart: ctx.session.cart,
    phone: ctx.session.phone,
    location: ctx.session.location,
    fulfillmentType,
    pickupTime: ctx.session.pickupTime,
    deliveryFee,
  });

  await ctx.reply("Buyurtma ma'lumotlari tayyor! Tekshirib chiqing 👇", {
    reply_markup: { remove_keyboard: true },
  });

  await ctx.reply(receiptText, {
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    reply_markup: getConfirmOrderKeyboard(),
  });
}

async function cancelOrderFlow(ctx) {
  ctx.session = createInitialSession();
  await ctx.reply('❌ Buyurtma bekor qilindi. Asosiy menyudasiz.', {
    reply_markup: getMainKeyboard(),
  });
}

// Inline callback: ✅ Tasdiqlash
orderFlowHandler.callbackQuery('order:confirm', async (ctx) => {
  try {
    await ctx.answerCallbackQuery();

    if (
      ctx.session.step !== FSM_STATES.CONFIRM_ORDER ||
      !ctx.session.cart ||
      !ctx.session.phone ||
      !ctx.session.location
    ) {
      await ctx.editMessageText(
        "⚠️ Ushbu buyurtma allaqachon rasmiylashtirilgan yoki bekor qilingan."
      );
      return;
    }

    // Qayta anti-frod tekshiruvi: qora ro'yxat va birinchi buyurtma limiti
    const blacklist = await checkBlacklist(ctx.from.id, ctx.session.phone);
    if (blacklist.blocked) {
      ctx.session = createInitialSession();
      await ctx.editMessageText(blacklist.reason);
      return;
    }

    const limitCheck = checkFirstOrderLimit(
      blacklist.user?.completedOrders ?? 0,
      ctx.session.cart.totalAmount
    );
    if (!limitCheck.allowed) {
      ctx.session = createInitialSession();
      await ctx.editMessageText(limitCheck.message, { parse_mode: 'HTML' });
      return;
    }

    const settings = await getSafeSettings();
    const fulfillmentType = ctx.session.fulfillmentType || 'DELIVERY';
    const deliveryFee = calculateDeliveryFee(
      ctx.session.cart.totalAmount || 0,
      settings,
      fulfillmentType
    );
    const grandTotal = (ctx.session.cart.totalAmount || 0) + deliveryFee;

    const order = await createOrder({
      telegramId: ctx.from.id,
      items: ctx.session.cart.items,
      totalAmount: grandTotal,
      deliveryFee,
      fulfillmentType,
      pickupTime: ctx.session.pickupTime || null,
      phone: ctx.session.phone,
      location: ctx.session.location,
    });

    ctx.session = createInitialSession();

    await ctx.editMessageText(
      [
        `✅ <b>Buyurtmangiz qabul qilindi!</b>`,
        `🆔 Buyurtma raqami: <b>${escapeHtml(order.orderNumber)}</b>`,
        '',
        "Operatorlarimiz tez orada ko'rib chiqishadi va sizga holat bo'yicha xabar beramiz.",
      ].join('\n'),
      { parse_mode: 'HTML' }
    );

    await ctx.reply('Asosiy menyu:', {
      reply_markup: getMainKeyboard(),
    });

    if (env.ADMIN_GROUP_ID) {
      try {
        const adminMsg = await ctx.api.sendMessage(
          env.ADMIN_GROUP_ID,
          buildAdminOrderText(order),
          {
            parse_mode: 'HTML',
            disable_web_page_preview: true,
            reply_markup: getAdminOrderKeyboard(order.id, order.status),
          }
        );
        await setOrderAdminMessageId(order.id, adminMsg.message_id);
      } catch (adminErr) {
        console.error('[ADMIN_GROUP_ID] Xabar yuborishda xatolik:', adminErr.message);
      }
    }
  } catch (error) {
    console.error('[order:confirm] Xatolik:', error);
    await ctx.reply(
      "Buyurtmani saqlashda xatolik yuz berdi. Iltimos, birozdan so'ng qayta urinib ko'ring.",
      { reply_markup: getMainKeyboard() }
    );
  }
});

// Inline callback: ❌ Bekor qilish
orderFlowHandler.callbackQuery('order:cancel', async (ctx) => {
  try {
    await ctx.answerCallbackQuery({ text: 'Buyurtma bekor qilindi' });
    ctx.session = createInitialSession();
    await ctx.editMessageText('❌ Buyurtma bekor qilindi.');
    await ctx.reply('Asosiy menyudasiz:', {
      reply_markup: getMainKeyboard(),
    });
  } catch (error) {
    console.error('[order:cancel] Xatolik:', error);
  }
});

// Kontakt qabul qilish (contact.user_id === ctx.from.id va blocked_phones tekshiruvi)
orderFlowHandler.on('message:contact', async (ctx, next) => {
  if (ctx.session.step !== FSM_STATES.ASK_PHONE) {
    return next();
  }

  try {
    const ownership = validateContactOwnership(ctx.message.contact, ctx.from.id);
    if (!ownership.valid) {
      await ctx.reply(ownership.message);
      return;
    }

    const normalized = normalizePhone(ctx.message.contact.phone_number);
    if (!normalized) {
      await ctx.reply("Telefon raqami noto'g'ri formatda. Iltimos, qaytadan yuboring.");
      return;
    }

    const blacklist = await checkBlacklist(ctx.from.id, normalized);
    if (blacklist.blocked) {
      ctx.session = createInitialSession();
      await ctx.reply(blacklist.reason, { reply_markup: getMainKeyboard() });
      return;
    }

    ctx.session.phone = normalized;
    await promptNextAfterPhone(ctx);
  } catch (error) {
    console.error('[ASK_PHONE:contact] Xatolik:', error);
    await ctx.reply('Raqamni qabul qilishda xatolik yuz berdi.');
  }
});

// Majburiy GPS lokatsiya qabul qilish + Haversine radius tekshiruvi
orderFlowHandler.on('message:location', async (ctx, next) => {
  if (ctx.session.step !== FSM_STATES.ASK_LOCATION) {
    return next();
  }

  try {
    const { latitude, longitude } = ctx.message.location;
    const radiusCheck = checkDeliveryRadius(latitude, longitude);

    if (!radiusCheck.allowed) {
      ctx.session = createInitialSession();
      await ctx.reply(radiusCheck.message, { reply_markup: getMainKeyboard() });
      return;
    }

    ctx.session.location = {
      latitude,
      longitude,
      addressText: null,
      apartmentDetails: null,
    };

    await promptForApartmentDetails(ctx, radiusCheck.distanceKm);
  } catch (error) {
    console.error('[ASK_LOCATION:location] Xatolik:', error);
    await ctx.reply('Lokatsiyani qabul qilishda xatolik yuz berdi.');
  }
});

const ACTIVE_FSM_STEPS = new Set([
  FSM_STATES.ASK_PHONE,
  FSM_STATES.ASK_FULFILLMENT,
  FSM_STATES.ASK_PICKUP_TIME,
  FSM_STATES.ASK_LOCATION,
  FSM_STATES.ASK_APARTMENT,
]);

orderFlowHandler.on('message:text', async (ctx, next) => {
  const step = ctx.session.step;
  const text = ctx.message.text.trim();

  if (!ACTIVE_FSM_STEPS.has(step) || text.startsWith('/')) {
    return next();
  }

  try {
    if (text === ORDER_BUTTONS.CANCEL) {
      await cancelOrderFlow(ctx);
      return;
    }

    if (step === FSM_STATES.ASK_PHONE) {
      if (text === ORDER_BUTTONS.KEEP_OLD_PHONE) {
        const user = await findUserByTelegramId(ctx.from.id);
        if (!user?.phone) {
          await ctx.reply(
            "Oldingi raqamingiz topilmadi. Iltimos, \"📱 Raqamni yuborish\" tugmasini bosing.",
            { reply_markup: getPhoneKeyboard(false) }
          );
          return;
        }

        const blacklist = await checkBlacklist(ctx.from.id, user.phone);
        if (blacklist.blocked) {
          ctx.session = createInitialSession();
          await ctx.reply(blacklist.reason, { reply_markup: getMainKeyboard() });
          return;
        }

        ctx.session.phone = user.phone;
        await promptNextAfterPhone(ctx);
        return;
      }

      await ctx.reply(
        "⚠️ Xavfsizlik uchun telefon raqamini qo'lda yozish mumkin emas. Iltimos, pastdagi <b>\"📱 Raqamni yuborish\"</b> tugmasini bosing.",
        { parse_mode: 'HTML' }
      );
      return;
    }

    if (step === FSM_STATES.ASK_FULFILLMENT) {
      if (text === ORDER_BUTTONS.BACK) {
        const user = await findUserByTelegramId(ctx.from.id);
        ctx.session.step = FSM_STATES.ASK_PHONE;
        await ctx.reply('📱 Telefon raqamingizni qaytadan yuboring:', {
          reply_markup: getPhoneKeyboard(Boolean(user?.phone)),
        });
        return;
      }

      const settings = await getSafeSettings();
      if (text === ORDER_BUTTONS.FULFILLMENT_DELIVERY) {
        if (!settings.deliveryEnabled) {
          await ctx.reply("Hozircha kuryer yetkazib berishi o'chirilgan. Iltimos, \"Borib olish\"ni tanlang.");
          return;
        }
        ctx.session.fulfillmentType = 'DELIVERY';
        ctx.session.pickupTime = null;
        await promptForLocation(ctx);
        return;
      }

      if (text === ORDER_BUTTONS.FULFILLMENT_PICKUP) {
        ctx.session.fulfillmentType = 'PICKUP';
        await promptForPickupTime(ctx);
        return;
      }

      await ctx.reply('Iltimos, quyidagi tugmalardan birini tanlang 👇');
      return;
    }

    if (step === FSM_STATES.ASK_PICKUP_TIME) {
      if (text === ORDER_BUTTONS.BACK) {
        await promptNextAfterPhone(ctx);
        return;
      }

      const settings = await getSafeSettings();
      ctx.session.fulfillmentType = 'PICKUP';
      ctx.session.pickupTime = text;
      ctx.session.location = {
        addressText: settings.pickupAddress || 'BeastFood filiali',
        apartmentDetails: null,
        latitude: null,
        longitude: null,
      };
      await showOrderConfirmation(ctx);
      return;
    }

    // 2-MODUL: ASK_LOCATION bosqichida matnli manzilga ruxsat berilmaydi!
    if (step === FSM_STATES.ASK_LOCATION) {
      if (text === ORDER_BUTTONS.BACK) {
        await promptNextAfterPhone(ctx);
        return;
      }

      await ctx.reply(
        "❌ Matn ko'rinishida (ko'cha yoki mo'ljal deb) manzil kiritish mumkin emas.\n\nIltimos, pastdagi <b>\"📍 Lokatsiya yuborish\"</b> tugmasi orqali aniq GPS koordinatangizni yuboring!",
        { parse_mode: 'HTML' }
      );
      return;
    }

    // GPS qabul qilingandan keyin uy/xonadon, podyezd, qavat ma'lumotini olish
    if (step === FSM_STATES.ASK_APARTMENT) {
      if (text.length < 2) {
        await ctx.reply("Iltimos, uy/xonadon raqami yoki qavat ma'lumotini to'liqroq yozing.");
        return;
      }

      ctx.session.location = {
        ...(ctx.session.location || {}),
        apartmentDetails: text,
      };
      await showOrderConfirmation(ctx);
    }
  } catch (error) {
    console.error('[orderFlowHandler:text] Xatolik:', error);
    await ctx.reply("Xatolik yuz berdi. Iltimos, qayta urinib ko'ring.");
  }
});
