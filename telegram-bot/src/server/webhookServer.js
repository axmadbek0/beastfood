import cors from 'cors';
import express from 'express';
import { env } from '../config/env.js';
import { createInitialSession } from '../database/sessionStorage.js';
import { beginOrderCheckout } from '../handlers/webAppHandler.js';
import { getMenuCategories } from '../services/menuService.js';
import { getSettings } from '../services/settingsService.js';
import { upsertTelegramUser } from '../services/userService.js';
import { createAdminRouter } from './adminRoutes.js';

export function createWebhookServer({ bot, sessionStorage }) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ ok: true, service: 'beastfood-backend' });
  });

  // Public endpoint for Telegram Mini App (respects Stop-list & Tanaffus mode)
  app.get('/api/public/menu', async (_req, res) => {
    try {
      const [categories, settings] = await Promise.all([
        getMenuCategories({ includeUnavailable: false }),
        getSettings(),
      ]);
      res.json({ ok: true, categories, settings });
    } catch (error) {
      console.error('[GET /api/public/menu]', error);
      res.status(500).json({ ok: false, error: error.message });
    }
  });

  // Admin Panel API routes
  app.use('/api/admin', createAdminRouter({ bot }));

  /**
   * Mini App API webhook endpoint:
   * POST /api/orders/webapp
   */
  app.post('/api/orders/webapp', async (req, res) => {
    try {
      if (env.WEBHOOK_SECRET) {
        const providedSecret = req.headers['x-webhook-secret'];
        if (providedSecret !== env.WEBHOOK_SECRET) {
          return res.status(401).json({ ok: false, error: "Noto'g'ri webhook kaliti" });
        }
      }

      const settings = await getSettings();
      if (settings.isPaused) {
        return res.status(503).json({
          ok: false,
          error: settings.pauseMessage || 'Restoran vaqtincha tanaffusda',
        });
      }

      const { telegramId, firstName, lastName, username } = req.body || {};
      if (!telegramId) {
        return res.status(400).json({ ok: false, error: 'telegramId majburiy' });
      }

      await upsertTelegramUser({
        id: telegramId,
        first_name: firstName,
        last_name: lastName,
        username,
      });

      const sessionKey = String(telegramId);
      const currentSession = (await sessionStorage.read(sessionKey)) || createInitialSession();

      const cart = await beginOrderCheckout({
        telegramId,
        rawCart: req.body,
        api: bot.api,
        session: currentSession,
      });

      await sessionStorage.write(sessionKey, currentSession);

      return res.json({
        ok: true,
        message: 'Buyurtma jarayoni botda boshlandi',
        cart,
      });
    } catch (error) {
      console.error('[POST /api/orders/webapp] Xatolik:', error);
      return res.status(400).json({
        ok: false,
        error: error.message || "So'rovni qayta ishlashda xatolik",
      });
    }
  });

  return app;
}
