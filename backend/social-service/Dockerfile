FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --production=false \
    --fetch-timeout=60000 \
    --fetch-retry-mintimeout=20000 \
    --fetch-retry-maxtimeout=120000

COPY . .

EXPOSE 3002

CMD ["npm", "run", "start:dev"]