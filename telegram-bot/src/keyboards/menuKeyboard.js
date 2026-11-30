import { InlineKeyboard } from 'grammy';
import { env } from '../config/env.js';
import { formatPrice } from '../utils/formatters.js';

function getCartCount(botCart = {}) {
  return Object.values(botCart).reduce((sum, item) => sum + item.quantity, 0);
}

function hasRealWebAppUrl() {
  return (
    typeof env.WEBAPP_URL === 'string' &&
    env.WEBAPP_URL.startsWith('https://') &&
    !env.WEBAPP_URL.includes('example.com')
  );
}

export function getCategoriesKeyboard(categories = [], botCart = {}) {
  const kb = new InlineKeyboard();

  categories.forEach((cat, idx) => {
    kb.text(cat.title, `menu:cat:${cat.id}`);
    if (idx % 2 === 1) kb.row();
  });

  if (categories.length % 2 === 1) kb.row();

  const totalCount = getCartCount(botCart);
  if (totalCount > 0) {
    kb.text(`🛒 Savat (${totalCount})`, 'menu:cart').row();
  }

  if (hasRealWebAppUrl()) {
    kb.webApp('🌐 Mini App menyuni ochish', env.WEBAPP_URL);
  }

  return kb;
}

export function getCategoryItemsKeyboard(category, botCart = {}) {
  const kb = new InlineKeyboard();

  for (const item of category.items || []) {
    const qty = botCart[String(item.id)]?.quantity || 0;
    const qtyBadge = qty > 0 ? ` (${qty} ta)` : '';
    kb.text(`${item.name} — ${formatPrice(item.price)}${qtyBadge}`, `menu:item:${item.id}`).row();
  }

  const totalCount = getCartCount(botCart);
  if (totalCount > 0) {
    kb.text(`🛒 Savat (${totalCount})`, 'menu:cart');
  }
  kb.text('⬅️ Kategoriyalar', 'menu:categories');

  return kb;
}

export function getItemDetailKeyboard(item, botCart = {}) {
  const kb = new InlineKeyboard();
  const qty = botCart[String(item.id)]?.quantity || 0;

  if (qty > 0) {
    kb.text('➖', `menu:item_dec:${item.id}`)
      .text(`${qty} ta`, 'menu:noop')
      .text('➕', `menu:item_add:${item.id}`)
      .row();
  } else {
    kb.text("➕ Savatga qo'shish", `menu:item_add:${item.id}`).row();
  }

  const totalCount = getCartCount(botCart);
  if (totalCount > 0) {
    kb.text(`🛒 Savat (${totalCount})`, 'menu:cart');
  }
  kb.text("⬅️ Bo'limga qaytish", `menu:cat:${item.categoryId}`);

  return kb;
}

export function getCartKeyboard(botCart = {}) {
  const kb = new InlineKeyboard();
  const entries = Object.values(botCart);

  for (const item of entries) {
    kb.text('➖', `menu:dec:${item.id}`)
      .text(`${item.name} (${item.quantity})`, 'menu:noop')
      .text('➕', `menu:add:${item.id}`)
      .row();
  }

  if (entries.length > 0) {
    kb.text('✅ Buyurtma berish', 'menu:checkout').row();
    kb.text('🗑 Savatni tozalash', 'menu:clear');
  }

  kb.text('⬅️ Menyuga qaytish', 'menu:categories');
  return kb;
}
