import { env } from './config/env.js';
import { disconnectPrisma, prisma } from './database/prisma.js';
import { createBot } from './bot.js';
import { createWebhookServer } from './server/webhookServer.js';

async function bootstrap() {
  try {
    await prisma.$connect();
    console.log('✅ PostgreSQL (Prisma) ulanishi muvaffaqiyatli.');

    const { bot, sessionStorage } = createBot();
    const app = createWebhookServer({ bot, sessionStorage });

    const server = app.listen(env.PORT, () => {
      console.log(`🌐 Webhook API server http://localhost:${env.PORT} da ishlamoqda.`);
    });

    await bot.api.deleteWebhook({ drop_pending_updates: false });
    await bot.api.setMyCommands([
      { command: 'start', description: 'Botni ishga tushirish' },
    ]);

    console.log('🤖 BeastFood Telegram bot ishga tushmoqda...');
    bot
      .start({
        onStart: (botInfo) => {
          console.log(`✅ Bot @${botInfo.username} muvaffaqiyatli ishga tushdi!`);
        },
      })
      .catch((botErr) => {
        console.error('❌ Telegram bot polling xatosi:', botErr);
      });

    const shutdown = async (signal) => {
      console.log(`\n🛑 ${signal} qabul qilindi. Tizim to'xtatilmoqda...`);
      await bot.stop();
      server.close();
      await disconnectPrisma();
      process.exit(0);
    };

    process.once('SIGINT', () => shutdown('SIGINT'));
    process.once('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('❌ Ilovani ishga tushirishda xatolik:', error);
    await disconnectPrisma();
    process.exit(1);
  }
}

bootstrap();
