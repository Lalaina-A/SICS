FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN if [ -f package-lock.json ]; then \
    npm ci --include=dev \
    --fetch-timeout=60000 \
    --fetch-retry-mintimeout=20000 \
    --fetch-retry-maxtimeout=120000; \
    else \
    npm install --include=dev \
    --fetch-timeout=60000 \
    --fetch-retry-mintimeout=20000 \
    --fetch-retry-maxtimeout=120000; \
    fi

COPY . .

RUN npm run prisma:generate

EXPOSE 3002

CMD ["sh", "-c", "npm run prisma:generate && npm run start:dev"]