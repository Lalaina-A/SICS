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

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Expose port
EXPOSE 3000

# Default command (can be overridden by docker-compose)
CMD ["npm", "run", "dev"]
