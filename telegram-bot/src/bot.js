import { Bot, session } from 'grammy';
import { env } from './config/env.js';
import { createInitialSession, createPrismaSessionStorage } from './database/sessionStorage.js';
import { adminHandler } from './handlers/adminHandler.js';
import { menuHandler } from './handlers/menuHandler.js';
import { orderFlowHandler } from './handlers/orderFlowHandler.js';
import { startHandler } from './handlers/startHandler.js';
import { webAppHandler } from './handlers/webAppHandler.js';

export function createBot() {
  const bot = new Bot(env.BOT_TOKEN);
  const sessionStorage = createPrismaSessionStorage();

  bot.use(
    session({
      initial: createInitialSession,
      storage: sessionStorage,
      getSessionKey: (ctx) => (ctx.from?.id ? String(ctx.from.id) : undefined),
    })
  );

  // Register modular handlers
  bot.use(adminHandler);
  bot.use(startHandler);
  bot.use(menuHandler);
  bot.use(webAppHandler);
  bot.use(orderFlowHandler);

  // Global error handler
  bot.catch((err) => {
    const ctx = err.ctx;
    console.error(`Bot xatoligi (update_id: ${ctx.update?.update_id}):`, err.error);
  });

  return { bot, sessionStorage };
}
