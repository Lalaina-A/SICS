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

# Build the frontend
RUN npm run build

# Use a lightweight web server to serve the built app
FROM node:22-alpine

WORKDIR /app

# Install serve to run the built app
RUN npm install -g serve \
    --fetch-timeout=60000 \
    --fetch-retry-mintimeout=20000 \
    --fetch-retry-maxtimeout=120000

# Copy built app from previous stage
COPY --from=0 /app/dist ./dist

# Expose port
EXPOSE 5173

# Start server
CMD ["serve", "-s", "dist", "-l", "5173"]
