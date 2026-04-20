FROM node:22-alpine

WORKDIR /app

# Install system dependencies required by Prisma and PostgreSQL
RUN apk add --no-cache \
    openssl \
    libssl3 \
    postgresql-client \
    build-base \
    python3

# Copy package files
COPY package*.json ./

# Install dependencies with increased timeout
RUN npm ci --production=false \
    --fetch-timeout=60000 \
    --fetch-retry-mintimeout=20000 \
    --fetch-retry-maxtimeout=120000

# Copy source code
COPY . .

# Expose port
EXPOSE 3000

# Default command (can be overridden by docker-compose)
CMD ["npm", "run", "dev"]
