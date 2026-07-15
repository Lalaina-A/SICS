FROM node:22-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies with increased timeout
RUN if [ -f package-lock.json ]; then \
    npm ci --include=dev \
    --legacy-peer-deps \
    --fetch-timeout=60000 \
    --fetch-retry-mintimeout=20000 \
    --fetch-retry-maxtimeout=120000; \
    else \
    npm install --include=dev \
    --legacy-peer-deps \
    --fetch-timeout=60000 \
    --fetch-retry-mintimeout=20000 \
    --fetch-retry-maxtimeout=120000; \
    fi

# Copy source code
COPY . .

EXPOSE 5173

# Default: run vite dev server (supports HMR + volume mounts)
CMD ["npx", "vite", "--host", "0.0.0.0", "--port", "5173"]
