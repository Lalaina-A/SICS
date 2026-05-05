SHELL := /bin/bash

COMPOSE ?= docker compose
COMPOSE_FILE ?= docker-compose.yml
PROJECT_NAME ?= sics

DC      := $(COMPOSE) -f $(COMPOSE_FILE) -p $(PROJECT_NAME)
DC_FULL := $(COMPOSE) -f $(COMPOSE_FILE) -f docker-compose.monitoring.yml -p $(PROJECT_NAME)

.PHONY: help up dev down stop restart build rebuild monitoring logs logs-auth logs-rag \
        logs-admin logs-social logs-frontend logs-nginx ps pull clean migrate test \
        ingest health quick-test quick-start wait-ready status

help:
	@echo "╔════════════════════════════════════════════════════════════╗"
	@echo "║  SICS - Secure Intelligence Collective System Makefile     ║"
	@echo "╚════════════════════════════════════════════════════════════╝"
	@echo ""
	@echo "QUICK START:"
	@echo "  make up           - Build and start core services (no monitoring)"
	@echo "  make dev          - Start core services without rebuilding"
	@echo "  make monitoring   - Add Prometheus, Loki, Promtail, Grafana on top"
	@echo "  make down         - Stop and remove all containers"
	@echo ""
	@echo "CORE COMMANDS:"
	@echo "  make up           - Build and start core services"
	@echo "  make dev          - Start existing containers (skip rebuild)"
	@echo "  make monitoring   - Start monitoring stack on top of core"
	@echo "  make stop         - Stop and remove core containers"
	@echo "  make down         - Alias for stop"
	@echo "  make restart      - Restart core services"
	@echo "  make rebuild      - Clean rebuild from scratch"
	@echo ""
	@echo "LOGGING:"
	@echo "  make logs         - Follow all service logs (tail 200 lines)"
	@echo "  make logs-auth    - auth-service logs only"
	@echo "  make logs-rag     - rag-service logs only"
	@echo "  make logs-admin   - admin-service logs only"
	@echo "  make logs-social  - social-service logs only"
	@echo "  make logs-frontend - frontend logs only"
	@echo "  make logs-nginx   - nginx logs only"
	@echo ""
	@echo "DATABASE & MIGRATION:"
	@echo "  make migrate      - Run all service migrations"
	@echo ""
	@echo "TESTING & STATUS:"
	@echo "  make test         - Run all test suites"
	@echo "  make health       - Check service health status"
	@echo "  make status       - Show running services status"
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

# ══════════ CORE OPERATIONS ══════════

# Build and start core services (no monitoring)
up:
	$(DC) up -d --build

# Start existing containers without rebuilding
dev:
	$(DC) up -d

# Start the monitoring stack on top of already-running core services
monitoring:
	$(DC_FULL) up -d prometheus loki promtail grafana
	@echo ""
	@echo "📊 Monitoring stack started:"
	@echo "   Grafana:    http://localhost:3000 (admin/admin)"
	@echo "   Prometheus: http://localhost:9090"
	@echo "   Loki:       http://localhost:3100"
	@echo ""

stop:
	$(DC_FULL) down --remove-orphans

down: stop

restart:
	$(DC) restart

build:
	$(DC) build

rebuild:
	$(DC_FULL) down --remove-orphans
	$(DC) build --no-cache
	$(DC) up -d

# ══════════ LOGGING ══════════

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

logs-frontend:
	$(DC) logs -f --tail=100 sics-frontend

logs-nginx:
	$(DC) logs -f --tail=100 sics-nginx-gateway

# ══════════ DATABASE OPERATIONS ══════════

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

# ══════════ TESTING ══════════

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

# ══════════ HEALTH & STATUS ══════════

health:
	@echo "Checking service health..."
	@echo "Auth Service:"
	@curl -ksS https://localhost:8443/api/auth/health | jq . || echo "❌ Down"
	@echo "RAG Service:"
	@curl -ksS https://localhost:8443/api/rag/health | jq . || echo "❌ Down"
	@echo "Admin Service:"
	@curl -ksS https://localhost:8443/api/admin/health | jq . || echo "❌ Down"
	@echo "Social Service:"
	@curl -ksS -X POST https://localhost:8443/api/social/internal/chat/health | jq . || echo "❌ Down"
	@echo "Qdrant Vector DB:"
	@curl -s http://localhost:6333/health | jq . || echo "❌ Down"

ps:
	$(DC) ps

pull:
	$(DC) pull

status:
	@echo "📊 Service Status:"
	@$(DC_FULL) ps --format "table {{.Names}}\t{{.Status}}"

# ══════════ CLEANUP ══════════

clean:
	$(DC_FULL) down --remove-orphans -v

# ══════════ DOCUMENT INGESTION ══════════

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

# ══════════ QUICK START ══════════

quick-start: up wait-ready health
	@echo ""
	@echo "✅ SICS Stack is ready!"
	@echo ""
	@echo "🌐 Access Points:"
	@echo "   Frontend:           http://localhost:8080"
	@echo "   RAG Service Docs:   http://localhost:8001/docs"
	@echo "   Admin Service Docs: http://localhost:8002/docs"
	@echo "   Qdrant Dashboard:   http://localhost:6334"
	@echo ""
	@echo "📋 Next Steps:"
	@echo "   1. Open http://localhost:8080 in your browser"
	@echo "   2. Create a test account"
	@echo "   3. Upload a document in the Documents section"
	@echo "   4. Ask a question in RAG Chat"
	@echo "   5. Check Admin dashboard for audit logs"
	@echo ""
	@echo "💡 Need monitoring? Run: make monitoring"
	@echo ""

wait-ready:
	@echo "⏳ Waiting for all services to be healthy..."
	@for i in $$(seq 1 120); do \
		HEALTHY=$$($(DC) ps --format "{{.Status}}" | grep -c "(healthy)"); \
		TOTAL=8; \
		echo -n "[$${HEALTHY}/$${TOTAL} healthy] "; \
		if [ "$$HEALTHY" -ge "$$TOTAL" ]; then \
			echo ""; \
			echo "✅ All services healthy!"; \
			break; \
		fi; \
		sleep 3; \
	done
	@sleep 3

quick-test:
	@echo "🧪 Running quick integration tests..."
	@echo ""
	@echo "1️⃣  Testing Auth Service..."
	@curl -ksS https://localhost:8443/api/auth/health | jq . || echo "❌ Auth service failed"
	@echo ""
	@echo "2️⃣  Testing RAG Service..."
	@curl -ksS https://localhost:8443/api/rag/health | jq . || echo "❌ RAG service failed"
	@echo ""
	@echo "3️⃣  Testing Admin Service..."
	@curl -ksS https://localhost:8443/api/admin/health | jq . || echo "❌ Admin service failed"
	@echo ""
	@echo "4️⃣  Testing Social Service..."
	@curl -ksS -X POST https://localhost:8443/api/social/internal/chat/health | jq . || echo "❌ Social service failed"
	@echo ""
	@echo "5️⃣  Testing Qdrant Vector DB..."
	@curl -s http://localhost:6333/health | jq . || echo "❌ Qdrant failed"
	@echo ""
	@echo "6️⃣  Testing Nginx Gateway..."
	@curl -s http://localhost:8080/health 2>/dev/null && echo "✅ Nginx OK" || echo "❌ Nginx failed"
	@echo ""
	@echo "✅ Quick tests complete!"
