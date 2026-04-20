SHELL := /bin/bash

COMPOSE ?= docker compose
COMPOSE_FILE ?= docker-compose.yml
PROJECT_NAME ?= sics

DC := $(COMPOSE) -f $(COMPOSE_FILE) -p $(PROJECT_NAME)

.PHONY: help run up stop down restart build rebuild logs logs-auth logs-rag logs-admin logs-social \
        ps pull clean migrate test ingest health

help:
	@echo "╔════════════════════════════════════════════════════════════╗"
	@echo "║  SICS - Secure Intelligence Collective System Makefile  ║"
	@echo "╚════════════════════════════════════════════════════════════╝"
	@echo ""
	@echo "CORE COMMANDS:"
	@echo "  make run          - Build and start all services (detached)"
	@echo "  make up           - Alias for run"
	@echo "  make stop         - Stop and remove containers"
	@echo "  make down         - Alias for stop"
	@echo "  make restart      - Restart all services"
	@echo "  make rebuild      - Clean rebuild from scratch"
	@echo ""
	@echo "LOGGING:"
	@echo "  make logs         - Follow all service logs (tail 200 lines)"
	@echo "  make logs-auth    - auth-service logs only"
	@echo "  make logs-rag     - rag-service logs only"
	@echo "  make logs-admin   - admin-service logs only"
	@echo "  make logs-social  - social-service logs only"
	@echo ""
	@echo "DATABASE & MIGRATION:"
	@echo "  make migrate      - Run all service migrations"
	@echo ""
	@echo "TESTING & STATUS:"
	@echo "  make test         - Run all test suites"
	@echo "  make health       - Check service health status"
	@echo "  make ps           - Show running services"
	@echo ""
	@echo "BUILD & CLEANUP:"
	@echo "  make build        - Build all service images"
	@echo "  make pull         - Pull latest base images"
	@echo "  make clean        - Remove stack, volumes, and orphans"
	@echo ""
	@echo "DOCUMENT INGESTION:"
	@echo "  make ingest FILE=path/to/doc.pdf LEVEL=2"
	@echo "    FILE  - Path to document (PDF, DOCX, or TXT)"
	@echo "    LEVEL - Clearance level (1-4, default: 1)"
	@echo ""

# Core operations
run:
	$(DC) up -d --build

up: run

stop:
	$(DC) down --remove-orphans

down: stop

restart:
	$(DC) restart

build:
	$(DC) build

rebuild:
	$(DC) down --remove-orphans
	$(DC) build --no-cache
	$(DC) up -d

# Logging
logs:
	$(DC) logs -f --tail=200

logs-auth:
	$(DC) logs -f --tail=100 sics-auth-service

logs-rag:
	$(DC) logs -f --tail=100 sics-rag-service

logs-admin:
	$(DC) logs -f --tail=100 sics-admin-service

logs-social:
	$(DC) logs -f --tail=100 sics-social-service

# Database operations
migrate:
	@echo "Running Prisma migrations for auth-service..."
	$(DC) exec -T auth-service npx prisma migrate deploy
	@echo "Running Prisma migrations for social-service..."
	$(DC) exec -T social-service npx prisma migrate deploy
	@echo "Running Alembic migrations for rag-service..."
	$(DC) exec -T rag-service uv run alembic upgrade head
	@echo "Running Alembic migrations for admin-service..."
	$(DC) exec -T admin-service uv run alembic upgrade head
	@echo "✓ All migrations completed"

# Testing
test:
	@echo "Running auth-service tests..."
	$(DC) exec -T auth-service npm test
	@echo "Running social-service tests..."
	$(DC) exec -T social-service npm test
	@echo "Running rag-service tests..."
	$(DC) exec -T rag-service uv run pytest
	@echo "Running admin-service tests..."
	$(DC) exec -T admin-service uv run pytest
	@echo "✓ All tests completed"

# Health check
health:
	@echo "Checking service health..."
	@echo "Auth Service:"
	@curl -s http://localhost:8080/api/auth/health | jq . || echo "❌ Down"
	@echo "RAG Service:"
	@curl -s http://localhost:8080/api/rag/health | jq . || echo "❌ Down"
	@echo "Admin Service:"
	@curl -s http://localhost:8080/api/admin/health | jq . || echo "❌ Down"
	@echo "Social Service:"
	@curl -s http://localhost:8080/api/social/health | jq . || echo "❌ Down"
	@echo "Qdrant Vector DB:"
	@curl -s http://localhost:6333/health | jq . || echo "❌ Down"

# Status
ps:
	$(DC) ps

pull:
	$(DC) pull

# Cleanup
clean:
	$(DC) down --remove-orphans -v

# Document ingestion (RAG)
ingest:
	@if [ -z "$(FILE)" ]; then \
		echo "Error: FILE parameter required"; \
		echo "Usage: make ingest FILE=path/to/doc.pdf LEVEL=2"; \
		exit 1; \
	fi
	@CLEARANCE_LEVEL=$${LEVEL:-1}; \
	echo "Ingesting document: $(FILE) at clearance level $$CLEARANCE_LEVEL"; \
	$(DC) exec -T rag-service curl -X POST "http://localhost:8001/api/rag/ingest" \
		-H "Authorization: Bearer $(JWT_TOKEN)" \
		-F "file=@$(FILE)" \
		-F "clearance_level=$$CLEARANCE_LEVEL"
