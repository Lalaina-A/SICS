FROM node:22-bookworm

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies with increased timeout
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

# Copy source code
COPY . .

# Generate Prisma client so enum/types are available to the app
RUN npm run prisma:generate

# Expose port
EXPOSE 3000

# Default command (can be overridden by docker-compose)
CMD ["sh", "-c", "npm run db:prepare && npm run dev"]
