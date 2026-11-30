import { Router } from 'express';
import { env } from '../config/env.js';
import { getCustomerStatusMessage, ORDER_STATUS } from '../constants/orderStatus.js';
import { getAdminOrderKeyboard } from '../keyboards/orderKeyboard.js';
import {
  createCategory,
  createMenuItem,
  deleteCategory,
  deleteMenuItem,
  getMenuCategories,
  toggleMenuItemAvailability,
  updateMenuItem,
} from '../services/menuService.js';
import {
  getAllOrders,
  serializeOrder,
  updateOrderStatus,
} from '../services/orderService.js';
import { getSettings, updateSettings } from '../services/settingsService.js';
import { getDashboardStats } from '../services/statsService.js';
import { buildAdminOrderText, escapeHtml } from '../utils/formatters.js';

export function createAdminRouter({ bot }) {
  const router = Router();

  // 1. Live Orders (Kanban)
  router.get('/orders', async (_req, res) => {
    try {
      const orders = await getAllOrders({ limit: 100 });
      res.json({ ok: true, orders });
    } catch (error) {
      console.error('[GET /api/admin/orders]', error);
      res.status(500).json({ ok: false, error: error.message });
    }
  });

  router.patch('/orders/:id/status', async (req, res) => {
    try {
      const orderId = Number(req.params.id);
      let { status, adminName = 'Web Admin' } = req.body || {};

      // Support COOKING alias from Web Admin Kanban -> PREPARING in Prisma
      if (status === 'COOKING') status = ORDER_STATUS.PREPARING;

      if (!Object.values(ORDER_STATUS).includes(status)) {
        return res.status(400).json({ ok: false, error: "Noto'g'ri status" });
      }

      const updatedOrder = await updateOrderStatus({
        orderId,
        status,
        adminName,
      });

      // Sync ADMIN_GROUP_ID Telegram message if present
      if (env.ADMIN_GROUP_ID && updatedOrder.adminMessageId) {
        try {
          await bot.api.editMessageText(
            env.ADMIN_GROUP_ID,
            updatedOrder.adminMessageId,
            buildAdminOrderText(updatedOrder),
            {
              parse_mode: 'HTML',
              disable_web_page_preview: true,
              reply_markup: getAdminOrderKeyboard(updatedOrder.id, updatedOrder.status),
            }
          );
        } catch (tgErr) {
          console.warn('[AdminRoutes] Guruh xabarini yangilab bo‘lmadi:', tgErr.message);
        }
      }

      // Notify customer via Telegram bot (responsive to DELIVERY vs PICKUP)
      const customerMsg = getCustomerStatusMessage(
        status,
        updatedOrder.fulfillmentType,
        updatedOrder.pickupTime
      );
      if (updatedOrder.user?.telegramId && customerMsg) {
        try {
          await bot.api.sendMessage(
            Number(updatedOrder.user.telegramId),
            [
              `📦 <b>Buyurtma ${escapeHtml(updatedOrder.orderNumber)}</b>`,
              '',
              customerMsg,
            ].join('\n'),
            { parse_mode: 'HTML' }
          );
        } catch (notifyErr) {
          console.warn('[AdminRoutes] Mijozga xabar yuborib bo‘lmadi:', notifyErr.message);
        }
      }

      res.json({ ok: true, order: serializeOrder(updatedOrder) });
    } catch (error) {
      console.error('[PATCH /api/admin/orders/:id/status]', error);
      res.status(400).json({ ok: false, error: error.message });
    }
  });

  // 2. Menu & Categories + Stop-list
  router.get('/menu', async (_req, res) => {
    try {
      const categories = await getMenuCategories({ includeUnavailable: true });
      res.json({ ok: true, categories });
    } catch (error) {
      console.error('[GET /api/admin/menu]', error);
      res.status(500).json({ ok: false, error: error.message });
    }
  });

  router.post('/categories', async (req, res) => {
    try {
      const { title, image, sortOrder } = req.body || {};
      if (!title?.trim()) {
        return res.status(400).json({ ok: false, error: 'Kategoriya nomi majburiy' });
      }
      const category = await createCategory({ title, image, sortOrder });
      res.status(201).json({ ok: true, category });
    } catch (error) {
      res.status(400).json({ ok: false, error: error.message });
    }
  });

  router.delete('/categories/:id', async (req, res) => {
    try {
      await deleteCategory(req.params.id);
      res.json({ ok: true });
    } catch (error) {
      res.status(400).json({ ok: false, error: error.message });
    }
  });

  router.post('/items', async (req, res) => {
    try {
      const { categoryId, name, price, description, image, isAvailable } = req.body || {};
      if (!categoryId || !name?.trim() || price === undefined) {
        return res.status(400).json({ ok: false, error: 'Kategoriya, nom va narx majburiy' });
      }
      const item = await createMenuItem({ categoryId, name, price, description, image, isAvailable });
      res.status(201).json({ ok: true, item });
    } catch (error) {
      res.status(400).json({ ok: false, error: error.message });
    }
  });

  router.put('/items/:id', async (req, res) => {
    try {
      const item = await updateMenuItem(req.params.id, req.body || {});
      res.json({ ok: true, item });
    } catch (error) {
      res.status(400).json({ ok: false, error: error.message });
    }
  });

  router.patch('/items/:id/toggle', async (req, res) => {
    try {
      const item = await toggleMenuItemAvailability(req.params.id);
      res.json({ ok: true, item });
    } catch (error) {
      res.status(400).json({ ok: false, error: error.message });
    }
  });

  router.delete('/items/:id', async (req, res) => {
    try {
      await deleteMenuItem(req.params.id);
      res.json({ ok: true });
    } catch (error) {
      res.status(400).json({ ok: false, error: error.message });
    }
  });

  // 3. Dashboard Stats
  router.get('/stats', async (_req, res) => {
    try {
      const stats = await getDashboardStats();
      res.json({ ok: true, stats });
    } catch (error) {
      console.error('[GET /api/admin/stats]', error);
      res.status(500).json({ ok: false, error: error.message });
    }
  });

  // 4. Settings
  router.get('/settings', async (_req, res) => {
    try {
      const settings = await getSettings();
      res.json({ ok: true, settings });
    } catch (error) {
      res.status(500).json({ ok: false, error: error.message });
    }
  });

  router.put('/settings', async (req, res) => {
    try {
      const settings = await updateSettings(req.body || {});
      res.json({ ok: true, settings });
    } catch (error) {
      res.status(400).json({ ok: false, error: error.message });
    }
  });

  return router;
}
