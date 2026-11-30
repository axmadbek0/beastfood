import 'dotenv/config';

const requiredVars = ['BOT_TOKEN'];

for (const key of requiredVars) {
  if (!process.env[key]) {
    throw new Error(`Majburiy muhit o'zgaruvchisi topilmadi: ${key}`);
  }
}

export const env = {
  BOT_TOKEN: process.env.BOT_TOKEN,
  ADMIN_GROUP_ID: process.env.ADMIN_GROUP_ID || '',
  WEBAPP_URL: process.env.WEBAPP_URL || 'https://example.com/menu',
  DATABASE_URL: process.env.DATABASE_URL || '',
  PORT: Number(process.env.PORT) || 3000,
  WEBHOOK_SECRET: process.env.WEBHOOK_SECRET || '',
  SUPPORT_PHONE: process.env.SUPPORT_PHONE || '+998 90 123 45 67',
  SUPPORT_USERNAME: process.env.SUPPORT_USERNAME || '@BeastFoodSupport',
  WORK_HOURS: process.env.WORK_HOURS || '09:00 - 23:00',
  MAX_FIRST_ORDER_AMOUNT: Number(process.env.MAX_FIRST_ORDER_AMOUNT) || 120000,
  MAX_DELIVERY_RADIUS_KM: Number(process.env.MAX_DELIVERY_RADIUS_KM) || 10,
  RESTAURANT_LAT: Number(process.env.RESTAURANT_LAT) || 41.2995,
  RESTAURANT_LON: Number(process.env.RESTAURANT_LON) || 69.2401,
};
