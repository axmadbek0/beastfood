# BeastFood Telegram Bot 🍔🚀

"BeastFood" tezkor ovqat yetkazib berish tizimi uchun **faqat NAQD pul** to'loviga asoslangan Telegram bot.

## Texnologiyalar
- **Node.js (ESM)** + **grammY**
- **Prisma ORM** + **PostgreSQL / Supabase**
- **Express** (Mini App API webhook uchun)

## Loyiha strukturasi
```text
src/
├── bot.js                     # grammY bot va session sozlamalari
├── index.js                   # Asosiy kirish nuqtasi (DB + Server + Bot)
├── config/env.js              # Muhit o'zgaruvchilari
├── constants/orderStatus.js   # FSM holatlari va buyurtma statuslari
├── database/
│   ├── prisma.js              # PrismaClient ulanishi
│   └── sessionStorage.js      # PostgreSQL asosidagi grammY session
├── handlers/
│   ├── startHandler.js        # /start, Buyurtmalarim, Aloqa
│   ├── webAppHandler.js       # Mini App (web_app_data) qabul qilish
│   ├── orderFlowHandler.js    # ASK_PHONE -> ASK_LOCATION -> CONFIRM_ORDER
│   └── adminHandler.js        # ADMIN_GROUP_ID inline tugmalari
├── keyboards/
│   ├── mainKeyboard.js        # Asosiy ReplyKeyboard
│   └── orderKeyboard.js       # Telefon, lokatsiya, chek va admin tugmalari
├── server/webhookServer.js    # POST /api/orders/webapp webhook endpoint
├── services/
│   ├── userService.js         # Foydalanuvchi CRUD
│   └── orderService.js        # Buyurtma yaratish (#BF-101+) va status yangilash
└── utils/formatters.js        # Chek, narx, vaqt va telefon formatlash
```

## O'rnatish va ishga tushirish

1. `.env` faylini tekshiring (`BOT_TOKEN`, `ADMIN_GROUP_ID`, `WEBAPP_URL`, `DATABASE_URL`):
   - `ADMIN_GROUP_ID` ga admin guruh ID sini yozing (masalan: `-1001234567890`).
   - `WEBAPP_URL` ga Mini App manzilingizni yozing.
   - `DATABASE_URL` ga PostgreSQL yoki Supabase ulanish manzilini yozing.

2. Prisma jadvallarini bazaga yozing:
```bash
npx prisma db push
```

3. Botni ishga tushiring:
```bash
npm start
# yoki ishlab chiqish rejimida:
npm run dev
```

## Mini App dan buyurtma yuborish
1. **Telegram `web_app_data` orqali:**
```json
{
  "items": [
    { "name": "Beast Burger", "price": 38000, "quantity": 2 },
    { "name": "Cola 0.5L", "price": 10000, "quantity": 1 }
  ],
  "totalPrice": 86000
}
```
2. **API Webhook orqali (`POST /api/orders/webapp`):**
Header: `x-webhook-secret: <WEBHOOK_SECRET>`
```json
{
  "telegramId": 123456789,
  "firstName": "Ali",
  "items": [
    { "name": "Beast Burger", "price": 38000, "quantity": 2 }
  ]
}
```
