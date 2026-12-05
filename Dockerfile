FROM node:22-slim

RUN apt-get update -y && apt-get install -y openssl ca-certificates && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# 1. Build Frontend (Admin Panel)
COPY Frontend/package*.json ./Frontend/
RUN cd Frontend && npm ci
COPY Frontend/ ./Frontend/
RUN cd Frontend && npm run build

# 2. Install Telegram Bot + Backend & generate Prisma Client
COPY telegram-bot/package*.json ./telegram-bot/
RUN cd telegram-bot && npm ci --omit=dev
COPY telegram-bot/ ./telegram-bot/
RUN cd telegram-bot && npx prisma generate

WORKDIR /app/telegram-bot
EXPOSE 3000

CMD ["sh", "-c", "npx prisma db push --skip-generate && npm start"]
