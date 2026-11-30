import { prisma } from './prisma.js';
import { FSM_STATES } from '../constants/orderStatus.js';

export function createInitialSession() {
  return {
    step: FSM_STATES.IDLE,
    cart: null,
    botCart: {},
    phone: null,
    fulfillmentType: 'DELIVERY',
    pickupTime: null,
    location: null,
  };
}

/**
 * grammY StorageAdapter backed by PostgreSQL (BotSession table).
 * Keeps user FSM state and cart intact across restarts and allows
 * the Mini App API webhook to update a user's session directly.
 */
export function createPrismaSessionStorage() {
  return {
    async read(key) {
      try {
        const record = await prisma.botSession.findUnique({ where: { key } });
        return record?.value ?? undefined;
      } catch (error) {
        console.error(`[SessionStorage] read xatosi (${key}):`, error.message);
        return undefined;
      }
    },

    async write(key, value) {
      try {
        await prisma.botSession.upsert({
          where: { key },
          update: { value },
          create: { key, value },
        });
      } catch (error) {
        console.error(`[SessionStorage] write xatosi (${key}):`, error.message);
      }
    },

    async delete(key) {
      try {
        await prisma.botSession.deleteMany({ where: { key } });
      } catch (error) {
        console.error(`[SessionStorage] delete xatosi (${key}):`, error.message);
      }
    },
  };
}
