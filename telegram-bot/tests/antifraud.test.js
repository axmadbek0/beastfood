import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkFirstOrderLimit,
  validateContactOwnership,
} from '../src/services/antifraud.js';
import { calculateDistanceKM, checkDeliveryRadius } from '../src/utils/geo.js';

test('checkFirstOrderLimit enforces 120 000 sum limit when completed_orders === 0', () => {
  assert.equal(checkFirstOrderLimit(0, 120000, 120000).allowed, true);

  const over = checkFirstOrderLimit(0, 150000, 120000);
  assert.equal(over.allowed, false);
  assert.match(over.message, /120 000 so'm/);

  // Automatically lifted when completed_orders >= 1
  assert.equal(checkFirstOrderLimit(1, 500000, 120000).allowed, true);
});

test('validateContactOwnership rejects foreign contacts', () => {
  const own = validateContactOwnership({ user_id: 111, phone_number: '+998901234567' }, 111);
  assert.equal(own.valid, true);

  const foreign = validateContactOwnership({ user_id: 222, phone_number: '+998901234567' }, 111);
  assert.equal(foreign.valid, false);
  assert.match(foreign.message, /Begona telefon raqamini/);
});

test('calculateDistanceKM & checkDeliveryRadius validate Haversine distance', () => {
  const dist = calculateDistanceKM(41.2995, 69.2401, 41.3111, 69.2797);
  assert.ok(dist > 2 && dist < 5);

  const ok = checkDeliveryRadius(41.3111, 69.2797, {
    restaurantLat: 41.2995,
    restaurantLon: 69.2401,
    maxRadiusKm: 10,
  });
  assert.equal(ok.allowed, true);

  // Samarkand coordinates (~270 km from Tashkent)
  const far = checkDeliveryRadius(39.6542, 66.9597, {
    restaurantLat: 41.2995,
    restaurantLon: 69.2401,
    maxRadiusKm: 10,
  });
  assert.equal(far.allowed, false);
  assert.match(far.message, /10 km radius/);
});
