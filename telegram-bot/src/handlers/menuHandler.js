import { Composer } from 'grammy';
import { FSM_STATES } from '../constants/orderStatus.js';
import { MAIN_BUTTONS } from '../keyboards/mainKeyboard.js';
import {
  getCartKeyboard,
  getCategoriesKeyboard,
  getCategoryItemsKeyboard,
  getItemDetailKeyboard,
} from '../keyboards/menuKeyboard.js';
import {
  getCategoryById,
  getMenuCategories,
  getMenuItemById,
} from '../services/menuService.js';
import { getSettings } from '../services/settingsService.js';
import { escapeHtml, formatPrice } from '../utils/formatters.js';
import { beginOrderCheckout } from './webAppHandler.js';

export const menuHandler = new Composer();

function buildCategoriesText(categories = [], botCart = {}) {
  if (categories.length === 0) {
    return "📭 <b>Hozircha menyuda kategoriyalar mavjud emas.</b>\n\nTez orada yangi taomlar qo'shiladi!";
  }

  const entries = Object.values(botCart);
  const lines = [
    '🍔 <b>BeastFood Menyusi</b>',
    '',
    'Kerakli kategoriyani tanlang:',
  ];

  if (entries.length > 0) {
    const total = entries.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const count = entries.reduce((sum, item) => sum + item.quantity, 0);
    lines.push('', `🛒 <b>Savatda:</b> ${count} ta taom (${formatPrice(total)})`);
  }

  return lines.join('\n');
}

function buildCategoryText(category) {
  const lines = [`<b>${escapeHtml(category.title)}</b>`, ''];
  if (!category.items || category.items.length === 0) {
    lines.push("Hozircha bu bo'limda mavjud taomlar yo'q.");
    return lines.join('\n');
  }

  for (const item of category.items) {
    lines.push(
      `• <b>${escapeHtml(item.name)}</b> — ${formatPrice(item.price)}`,
      item.description ? `  <i>${escapeHtml(item.description)}</i>` : ''
    );
  }
  lines.push('', "Batafsil ko'rish va savatga qo'shish uchun taomni tanlang 👇");
  return lines.filter((line, idx, arr) => !(line === '' && arr[idx - 1] === '')).join('\n');
}

function buildItemDetailText(item, botCart = {}) {
  const key = String(item.id);
  const qty = botCart[key]?.quantity || 0;
  const lines = [
    `🍽 <b>${escapeHtml(item.name)}</b>`,
    '',
  ];

  if (item.description) {
    lines.push(`📝 ${escapeHtml(item.description)}`);
  }
  lines.push(`💰 <b>Narxi:</b> ${formatPrice(item.price)}`);

  if (qty > 0) {
    lines.push(`🛒 <b>Savatda:</b> ${qty} ta (${formatPrice(qty * item.price)})`);
  }

  return lines.join('\n');
}

function buildCartText(botCart = {}) {
  const entries = Object.values(botCart);
  if (entries.length === 0) {
    return "🛒 <b>Savatingiz hozircha bo'sh.</b>\n\nMenyudan taom tanlang!";
  }

  let total = 0;
  const lines = ['🛒 <b>Sizning savatingiz:</b>', ''];
  entries.forEach((item, idx) => {
    const lineTotal = item.price * item.quantity;
    total += lineTotal;
    lines.push(
      `${idx + 1}. <b>${escapeHtml(item.name)}</b> × ${item.quantity} = ${formatPrice(lineTotal)}`
    );
  });

  lines.push('', `💰 <b>Jami:</b> ${formatPrice(total)}`, "💵 <b>To'lov turi:</b> Naqd pul");
  return lines.join('\n');
}

async function showPhotoView(ctx, imageUrl, caption, replyMarkup) {
  const hasPhoto = Boolean(ctx.callbackQuery?.message?.photo);

  try {
    if (hasPhoto && imageUrl) {
      await ctx.editMessageMedia(
        {
          type: 'photo',
          media: imageUrl,
          caption,
          parse_mode: 'HTML',
        },
        { reply_markup: replyMarkup }
      );
      return;
    }

    if (imageUrl) {
      await ctx.deleteMessage().catch(() => {});
      await ctx.replyWithPhoto(imageUrl, {
        caption,
        parse_mode: 'HTML',
        reply_markup: replyMarkup,
      });
      return;
    }
  } catch (photoError) {
    console.warn('[MenuPhoto] Rasm yuklashda xatolik, matnga o‘tilmoqda:', photoError.message);
  }

  await showTextView(ctx, caption, replyMarkup);
}

async function showTextView(ctx, text, replyMarkup) {
  const hasPhoto = Boolean(ctx.callbackQuery?.message?.photo);

  if (hasPhoto) {
    await ctx.deleteMessage().catch(() => {});
    await ctx.reply(text, {
      parse_mode: 'HTML',
      reply_markup: replyMarkup,
    });
    return;
  }

  await ctx.editMessageText(text, {
    parse_mode: 'HTML',
    reply_markup: replyMarkup,
  });
}

function addItemToCart(session, item) {
  const key = String(item.id);
  const botCart = { ...(session.botCart || {}) };
  const current = botCart[key];
  botCart[key] = {
    id: key,
    name: item.name,
    price: item.price,
    quantity: (current?.quantity || 0) + 1,
  };
  session.botCart = botCart;
  return botCart;
}

function decItemFromCart(session, itemId) {
  const key = String(itemId);
  const botCart = { ...(session.botCart || {}) };
  if (botCart[key]) {
    if (botCart[key].quantity <= 1) {
      delete botCart[key];
    } else {
      botCart[key] = {
        ...botCart[key],
        quantity: botCart[key].quantity - 1,
      };
    }
    session.botCart = botCart;
  }
  return botCart;
}

menuHandler.hears(MAIN_BUTTONS.MENU, async (ctx) => {
  try {
    ctx.session.step = FSM_STATES.IDLE;
    const settings = await getSettings();
    if (settings.isPaused) {
      await ctx.reply(`⏸ <b>Restoran tanaffusda</b>\n\n${escapeHtml(settings.pauseMessage)}`, {
        parse_mode: 'HTML',
      });
      return;
    }

    const categories = await getMenuCategories({ includeUnavailable: false });
    const botCart = ctx.session.botCart || {};
    await ctx.reply(buildCategoriesText(categories, botCart), {
      parse_mode: 'HTML',
      reply_markup: getCategoriesKeyboard(categories, botCart),
    });
  } catch (error) {
    console.error('[Menyu] Xatolik:', error);
    await ctx.reply("Menyuni ochishda xatolik yuz berdi.");
  }
});

menuHandler.callbackQuery('menu:noop', async (ctx) => {
  await ctx.answerCallbackQuery();
});

menuHandler.callbackQuery('menu:categories', async (ctx) => {
  try {
    await ctx.answerCallbackQuery();
    const categories = await getMenuCategories({ includeUnavailable: false });
    const botCart = ctx.session.botCart || {};
    await showTextView(
      ctx,
      buildCategoriesText(categories, botCart),
      getCategoriesKeyboard(categories, botCart)
    );
  } catch (error) {
    console.error('[menu:categories] Xatolik:', error);
  }
});

menuHandler.callbackQuery(/^menu:cat:(\d+)$/, async (ctx) => {
  try {
    await ctx.answerCallbackQuery();
    const category = await getCategoryById(ctx.match[1], { includeUnavailable: false });
    if (!category) {
      await ctx.answerCallbackQuery({ text: "Bu kategoriya o'chirilgan", show_alert: true });
      return;
    }

    const botCart = ctx.session.botCart || {};
    await showPhotoView(
      ctx,
      category.image,
      buildCategoryText(category),
      getCategoryItemsKeyboard(category, botCart)
    );
  } catch (error) {
    console.error('[menu:cat] Xatolik:', error);
  }
});

menuHandler.callbackQuery(/^menu:item:(\d+)$/, async (ctx) => {
  try {
    await ctx.answerCallbackQuery();
    const item = await getMenuItemById(ctx.match[1]);
    if (!item || !item.isAvailable) {
      await ctx.answerCallbackQuery({ text: 'Bu taom hozircha mavjud emas', show_alert: true });
      return;
    }

    const botCart = ctx.session.botCart || {};
    await showPhotoView(
      ctx,
      item.image,
      buildItemDetailText(item, botCart),
      getItemDetailKeyboard(item, botCart)
    );
  } catch (error) {
    console.error('[menu:item] Xatolik:', error);
  }
});

menuHandler.callbackQuery(/^menu:item_add:(\d+)$/, async (ctx) => {
  try {
    const item = await getMenuItemById(ctx.match[1]);
    if (!item || !item.isAvailable) {
      await ctx.answerCallbackQuery({ text: 'Taom hozircha mavjud emas', show_alert: true });
      return;
    }

    const botCart = addItemToCart(ctx.session, item);
    await ctx.answerCallbackQuery({ text: `✅ ${item.name} savatga qo'shildi` });

    const caption = buildItemDetailText(item, botCart);
    const replyMarkup = getItemDetailKeyboard(item, botCart);

    if (ctx.callbackQuery.message?.photo) {
      await ctx.editMessageCaption({ caption, parse_mode: 'HTML', reply_markup: replyMarkup });
    } else {
      await ctx.editMessageText(caption, { parse_mode: 'HTML', reply_markup: replyMarkup });
    }
  } catch (error) {
    console.error('[menu:item_add] Xatolik:', error);
  }
});

menuHandler.callbackQuery(/^menu:item_dec:(\d+)$/, async (ctx) => {
  try {
    const item = await getMenuItemById(ctx.match[1]);
    if (!item) {
      await ctx.answerCallbackQuery({ text: 'Taom topilmadi' });
      return;
    }

    const botCart = decItemFromCart(ctx.session, item.id);
    await ctx.answerCallbackQuery();

    const caption = buildItemDetailText(item, botCart);
    const replyMarkup = getItemDetailKeyboard(item, botCart);

    if (ctx.callbackQuery.message?.photo) {
      await ctx.editMessageCaption({ caption, parse_mode: 'HTML', reply_markup: replyMarkup });
    } else {
      await ctx.editMessageText(caption, { parse_mode: 'HTML', reply_markup: replyMarkup });
    }
  } catch (error) {
    console.error('[menu:item_dec] Xatolik:', error);
  }
});

menuHandler.callbackQuery(/^menu:add:(\d+)$/, async (ctx) => {
  try {
    const item = await getMenuItemById(ctx.match[1]);
    if (!item || !item.isAvailable) {
      await ctx.answerCallbackQuery({ text: 'Taom hozircha mavjud emas', show_alert: true });
      return;
    }

    const botCart = addItemToCart(ctx.session, item);
    await ctx.answerCallbackQuery({ text: `✅ ${item.name} savatga qo'shildi` });
    await showTextView(ctx, buildCartText(botCart), getCartKeyboard(botCart));
  } catch (error) {
    console.error('[menu:add] Xatolik:', error);
  }
});

menuHandler.callbackQuery(/^menu:dec:(\d+)$/, async (ctx) => {
  try {
    const botCart = decItemFromCart(ctx.session, ctx.match[1]);
    await ctx.answerCallbackQuery();
    await showTextView(ctx, buildCartText(botCart), getCartKeyboard(botCart));
  } catch (error) {
    console.error('[menu:dec] Xatolik:', error);
  }
});

menuHandler.callbackQuery('menu:cart', async (ctx) => {
  try {
    await ctx.answerCallbackQuery();
    const botCart = ctx.session.botCart || {};
    await showTextView(ctx, buildCartText(botCart), getCartKeyboard(botCart));
  } catch (error) {
    console.error('[menu:cart] Xatolik:', error);
  }
});

menuHandler.callbackQuery('menu:clear', async (ctx) => {
  try {
    ctx.session.botCart = {};
    await ctx.answerCallbackQuery({ text: 'Savat tozalandi' });
    const categories = await getMenuCategories({ includeUnavailable: false });
    await showTextView(
      ctx,
      buildCategoriesText(categories, {}),
      getCategoriesKeyboard(categories, {})
    );
  } catch (error) {
    console.error('[menu:clear] Xatolik:', error);
  }
});

menuHandler.callbackQuery('menu:checkout', async (ctx) => {
  try {
    const entries = Object.values(ctx.session.botCart || {});
    if (entries.length === 0) {
      await ctx.answerCallbackQuery({ text: "Savat bo'sh!", show_alert: true });
      return;
    }

    await ctx.answerCallbackQuery();
    await ctx.editMessageReplyMarkup({ reply_markup: undefined });

    const totalPrice = entries.reduce((sum, item) => sum + item.price * item.quantity, 0);
    ctx.session.botCart = {};

    await beginOrderCheckout({
      telegramId: ctx.from.id,
      rawCart: { items: entries, totalPrice },
      api: ctx.api,
      session: ctx.session,
    });
  } catch (error) {
    console.error('[menu:checkout] Xatolik:', error);
    await ctx.reply("Buyurtmani boshlashda xatolik yuz berdi.");
  }
});
