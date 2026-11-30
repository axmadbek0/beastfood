import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAdminOrderText,
  buildOrderReceiptText,
  formatPrice,
  normalizePhone,
  parseMiniAppCart,
} from '../src/utils/formatters.js';
import { ORDER_STATUS } from '../src/constants/orderStatus.js';

test('formatPrice formats UZS amounts cleanly', () => {
  assert.equal(formatPrice(45000), "45 000 so'm");
  assert.equal(formatPrice(1250000), "1 250 000 so'm");
  assert.equal(formatPrice(0), "0 so'm");
});

test('normalizePhone validates and normalizes Uzbek phone numbers', () => {
  assert.equal(normalizePhone('+998901234567'), '+998901234567');
  assert.equal(normalizePhone('998 90 123 45 67'), '+998901234567');
  assert.equal(normalizePhone('901234567'), '+998901234567');
  assert.equal(normalizePhone('12345'), null);
});

test('parseMiniAppCart parses items and calculates total', () => {
  const payload = JSON.stringify({
    items: [
      { name: 'Beast Burger', price: 38000, quantity: 2 },
      { title: 'Cola 0.5L', price: 10000, qty: 1 },
    ],
  });

  const cart = parseMiniAppCart(payload);
  assert.equal(cart.items.length, 2);
  assert.equal(cart.totalAmount, 86000);
});

test('parseMiniAppCart throws on empty cart without orderId', () => {
  assert.throws(() => parseMiniAppCart({ items: [] }), /Savat bo'sh/);
});

test('buildOrderReceiptText includes cash payment and items', () => {
  const receipt = buildOrderReceiptText({
    cart: {
      items: [{ name: 'Lavash', price: 32000, quantity: 1 }],
      totalAmount: 32000,
    },
    phone: '+998901234567',
    location: { addressText: 'Chilonzor 9', latitude: null, longitude: null },
  });

  assert.match(receipt, /Buyurtma cheki/);
  assert.match(receipt, /Lavash/);
  assert.match(receipt, /32 000 so'm/);
  assert.match(receipt, /Naqd pul/);
  assert.match(receipt, /\+998901234567/);
  assert.match(receipt, /Chilonzor 9/);
});

test('buildAdminOrderText includes order number and status history', () => {
  const text = buildAdminOrderText({
    orderNumber: '#BF-101',
    status: ORDER_STATUS.ACCEPTED,
    phone: '+998901234567',
    addressText: 'Toshkent, Yunusobod',
    latitude: null,
    longitude: null,
    items: [{ name: 'Pizza', price: 70000, quantity: 1 }],
    totalAmount: 70000,
    createdAt: new Date('2026-11-30T16:30:00Z'),
    user: { firstName: 'Ali', lastName: 'Valiyev', username: 'alivaliyev' },
    statusHistory: [
      { status: ORDER_STATUS.ACCEPTED, adminName: '@admin_user', time: '21:35' },
    ],
  });

  assert.match(text, /#BF-101/);
  assert.match(text, /@admin_user/);
  assert.match(text, /21:35/);
  assert.match(text, /Naqd pul/);
});
