# SICS — Secure Intelligence Collaborative System

## Description

**SICS** is a sovereign RAG (Retrieval-Augmented Generation) platform for organizations that need to query their internal knowledge base securely, collaborate on findings in real time, and track knowledge gaps — all while enforcing strict hierarchical access control across a polyglot microservice architecture.

### Goal

Deliver a production-grade, security-first document intelligence system where every answer is grounded in verified internal sources, every access is audited, knowledge gaps are automatically surfaced, and teams can act on what they discover together — closing the full loop from *query* to *discussion* to *resolution*.

### What Makes It Different

Most RAG systems are chatbots with document search. SICS is a **Knowledge Governance Engine** built around a three-phase cycle:

```
  ┌─────────────┐     ┌──────────────────┐     ┌──────────────────┐
  │  DISCOVER   │────▶│    COLLABORATE   │────▶│     RESOLVE      │
  │             │     │                  │     │                  │
  │ RAG queries │     │ Discuss findings │     │ Gap Analysis +   │
  │ on internal │     │ in clearance-    │     │ Admin dashboard  │
  │ documents   │     │ gated channels.  │     │ tracks what's    │
  │             │     │ Share citations. │     │ still unknown.   │
  └─────────────┘     └──────────────────┘     └──────────────────┘
```

### Architecture

```
             ┌──────────────────────────────────────────────────────┐
             │                  Nginx API Gateway                    │
             │          (reverse proxy + TLS termination)            │
             └──┬─────────────┬──────────────┬──────────────┬───────┘
                │             │              │              │
    ┌───────────▼──┐  ┌───────▼──────┐  ┌───▼──────────┐  ┌▼────────────────┐
    │ auth-service │  │ rag-service  │  │admin-service │  │ social-service  │
    │ Node/Express │  │Python/FastAPI│  │Python/FastAPI│  │   Node.js/      │
    │ + Prisma ORM │  │+ SQLAlchemy  │  │+ SQLAlchemy  │  │   Express/      │
    │ + PostgreSQL │  │+ Qdrant      │  │+ PostgreSQL  │  │   Prisma ORM    │
    └──────────────┘  └──────────────┘  └──────────────┘  │ + PostgreSQL    │
                               ┌──────────┐               └─────────────────┘
                               │ frontend │
                               │Vite+React│
                               │ + MUI 5  │
                               └──────────┘
```

| Service | Language / Framework | Port | Responsibility |
|---------|---------------------|------|----------------|
| `auth-service` | Node.js + Express + TypeScript + Prisma | 3001 | Registration, login, JWT, refresh tokens, TOTP 2FA, RBAC, employee profiles, admin user management |
| `rag-service` | Python 3.11 + FastAPI + SQLAlchemy | 8001 | Document ingestion, semantic chunking, hybrid vector search, LLM generation, streaming, clearance management |
| `admin-service` | Python 3.11 + FastAPI + SQLAlchemy | 8002 | Gap Analysis, analytics dashboard, centralized audit logs, feedback, system health |
| `social-service` | Node.js + Express + Prisma | 3002 | Private chat, group channels, citation sharing, gap notifications |
| `frontend` | Vite + React 18 + TypeScript + MUI 5 | 3000 | SPA: RAG chat, collaboration layer, document manager, admin dashboard, user management |
| `nginx` | Nginx | 8080/8443 | API Gateway, reverse proxy, TLS termination |

---

## Quick Start

### Prerequisites

- Docker + Docker Compose v2
- GNU Make
- A Google Gemini API key ([get one here](https://aistudio.google.com/app/apikey))

### Configuration

```bash
cp .env.example .env
```

Key variables in `.env`:

```env
# ── Shared ──────────────────────────────────────────────
JWT_SECRET=your-shared-jwt-secret-min-32-chars
INTERNAL_SERVICE_TOKEN=sics-internal-token-dev

# ── Bootstrap admin ─────────────────────────────────────
ADMIN_BOOTSTRAP_EMAIL=admin@yourorg.com
ADMIN_BOOTSTRAP_PASSWORD=change-me-on-first-login

# ── Gemini ──────────────────────────────────────────────
GEMINI_API_KEY=your-gemini-api-key
```

### Run

```bash
make up            # Build and start all services
make wait-ready    # Wait for all services to be healthy
make health        # Check all service health endpoints
```

**Access points:**

| Endpoint | URL |
|----------|-----|
| Frontend | `http://localhost:3000` |
| API Gateway (HTTP) | `http://localhost:8080` |
| API Gateway (HTTPS) | `https://localhost:8443` |
| rag-service docs | `http://localhost:8001/docs` |
| admin-service docs | `http://localhost:8002/docs` |
| Qdrant dashboard | `http://localhost:6334` |

### Commands

```bash
make up               # Build and start all services
make dev              # Start existing containers (skip rebuild)
make stop             # Stop all services
make restart          # Restart all services
make logs             # Tail all service logs
make logs-auth        # auth-service logs only
make logs-rag         # rag-service logs only
make logs-admin       # admin-service logs only
make logs-social      # social-service logs only
make migrate          # Run all database migrations
make test             # Run all test suites
make health           # Check all service health endpoints
make ingest FILE=path/to/doc.pdf LEVEL=2
make clean            # Remove stack, volumes, and orphans
make monitoring       # Start Prometheus + Grafana + Loki stack
make quick-start      # Build, wait-ready, health check in one shot
```

---

## Features

### RAG & Intelligence

| Feature | Description |
|---------|-------------|
| **Multi-format ingestion** | PDF, DOCX, TXT via IBM Docling for semantic parsing |
| **Semantic chunking** | Section-aware chunker that splits on markdown headings, ASCII separators, and ALL-CAPS title lines (1024 char chunks) |
| **Local embeddings** | all-MiniLM-L6-v2 — documents never leave the server for embedding |
| **Hybrid search** | Dense vector (Qdrant) + sparse BM25, merged via Reciprocal Rank Fusion |
| **Native security filtering** | `security_tag <= clearance_level` enforced inside the Qdrant query — unauthorized chunks are never fetched |
| **Cross-Encoder re-ranking** | Second-pass relevance scoring before LLM context assembly |
| **LLM generation** | Gemini 2.5 Flash with structured system prompt, anti-hallucination guardrails, and inline `[Source N]` citations |
| **Streaming responses** | Token-by-token delivery over HTTP with JSON-line protocol |
| **Confidence scoring** | 60% best chunk + 20% average + 20% chunk coverage formula |
| **Gap detection** | Auto-detects low-confidence queries (< 0.7) and logs them |
| **Query history** | Full query + answer + confidence + source chunks logged per user |

### Security & Access Control

| Feature | Description |
|---------|-------------|
| **RBAC** | Three roles: Admin, Manager, User — enforced via JWT claims |
| **Clearance levels** | 4 levels (Public → Restricted → Confidential → Secret) — governs document access AND channel membership |
| **TOTP 2FA** | QR code setup, authenticator app verification, enforced for Admin accounts |
| **JWT lifecycle** | Access tokens (30min) + refresh tokens (7d) with revocation |
| **Change password** | Self-service password change with current password verification |
| **Admin password reset** | Admin can reset any user's password — generates temporary credentials |
| **Centralized audit trail** | All auth events (login, logout, 2FA, password changes) and admin actions flow from auth-service → admin-service for unified querying |

### Administration

| Feature | Description |
|---------|-------------|
| **Admin dashboard** | System health, today's logs, knowledge gaps, active users, avg response time |
| **User management** | Edit roles, clearance levels, employee profiles, deactivate/activate, password reset |
| **Document clearance** | Admins can change document clearance levels — updates both PostgreSQL and Qdrant metadata |
| **Audit log viewer** | Server-side paginated table with action, status, period, and IP filters |
| **Gap analysis** | Detected knowledge gaps with theme extraction, severity breakdown, and resolution status |
| **Analytics** | Time-series query volume, gap trends, document coverage, feedback distribution |

### Collaboration

| Feature | Description |
|---------|-------------|
| **Private chat (DMs)** | One-to-one conversations with persistent history |
| **Group channels** | Clearance-gated channels with real-time messaging |
| **Citation forwarding** | Forward RAG answers as structured citation messages with source references |
| **Gap notifications** | Knowledge gaps pushed to relevant group channels in real time |

### Frontend UX

| Feature | Description |
|---------|-------------|
| **Design system** | Reusable `sics/` component library (SicsPageContainer, SicsStatCard, SicsStatusChip, SicsDataTable, etc.) |
| **Markdown rendering** | RAG answers rendered as formatted markdown (bold, lists, code blocks) |
| **Step-by-step loading** | "Searching documents..." → "Found N sources on [filenames]" → streaming content with blinking cursor |
| **User avatars** | Reusable UserAvatar component with initials fallback |
| **Theme persistence** | Dark/light mode + color preset saved to localStorage |
| **Toast notifications** | Centralized notification store with auto-error extraction from Axios responses |
| **Route protection** | Auth guards redirect unauthenticated users; admin routes restricted by role |
| **Employee directory** | Browse colleague profiles, job titles, departments |
| **Feedback system** | Submit feedback (comment-only) with centralized viewer for admins |

---

## Tech Stack

### Frontend

| Technology | Purpose |
|------------|---------|
| React 18 + TypeScript | Component-based SPA |
| Vite 5 | Dev server and bundler |
| MUI (Material UI) 5 | UI component library |
| Zustand | Client state (auth session, notifications) |
| React Router 6 | Client-side routing |
| Axios | HTTP client with interceptors |
| socket.io-client | WebSocket for RAG streaming and real-time chat |
| react-markdown | Markdown rendering for RAG answers |
| qrcode.react | TOTP/2FA QR code display |

### Backend — auth-service (Node.js)

| Technology | Purpose |
|------------|---------|
| Node.js 20 + TypeScript | Runtime |
| Express 5 | HTTP framework |
| Prisma ORM | Schema-driven DB access and migrations |
| PostgreSQL 16 | Users, roles, clearance levels, tokens, employee profiles |
| jsonwebtoken | JWT signing and verification |
| bcryptjs | Password hashing |
| speakeasy + qrcode | TOTP 2FA and QR code generation |
| helmet + express-rate-limit | Security middleware |

### Backend — rag-service (Python)

| Technology | Purpose |
|------------|---------|
| Python 3.11 | Runtime |
| FastAPI | Async REST API with streaming |
| SQLAlchemy + Alembic | ORM and migrations |
| PostgreSQL 16 | Document metadata, chunk index, query logs |
| Qdrant | Vector store with payload-based security filtering |
| google-generativeai | Gemini API client |
| sentence-transformers | Local embeddings (all-MiniLM-L6-v2) |
| rank_bm25 | BM25 sparse retrieval |
| docling (IBM) | Document parsing and semantic chunking |

### Backend — admin-service (Python)

| Technology | Purpose |
|------------|---------|
| Python 3.11 | Runtime |
| FastAPI | REST API |
| SQLAlchemy + Alembic | ORM and migrations |
| PostgreSQL 16 | Audit logs, knowledge gaps, analytics snapshots, system health |
| APScheduler | Scheduled gap aggregation and cleanup jobs |

### Backend — social-service (Node.js)

| Technology | Purpose |
|------------|---------|
| Node.js 20 + TypeScript | Runtime |
| Express | HTTP framework |
| Prisma ORM | Schema-driven DB access and migrations |
| PostgreSQL 16 | Conversations, messages, channels, memberships |

### Infrastructure

| Technology | Purpose |
|------------|---------|
| Docker + Docker Compose | All services and databases containerized |
| Nginx | Path-based API routing, TLS termination, rate limiting |
| Qdrant (Docker) | Standalone vector database |
| Prometheus + Grafana + Loki | Optional monitoring stack |

---

## Database Schema

### auth-service — sics_auth (Prisma / PostgreSQL)

| Model | Key Fields |
|-------|------------|
| **User** | `id` (UUID), `username`, `email`, `password_hash`, `role` (ADMIN/MANAGER/USER), `clearance_level` (1–4), `is_active`, `status`, `avatar_url`, `is_2fa_enabled`, `totp_secret` |
| **EmployeeProfile** | `user_id` (FK), `employee_id`, `first_name`, `last_name`, `job_title`, `department`, `team`, `phone`, `office_location`, `manager_id` (FK to User) |
| **RefreshToken** | `user_id` (FK), `token_hash`, `is_revoked`, `expires_at` |
| **AuditLog** | `user_id` (FK), `action`, `status`, `reason`, `timestamp` |

### rag-service — sics_rag (SQLAlchemy / PostgreSQL)

| Model | Key Fields |
|-------|------------|
| **Document** | `id` (UUID), `filename`, `uploaded_by_id`, `clearance_level`, `status` (processing/completed/failed), `processing_phase` (extracting/chunking/embedding/indexing) |
| **DocumentChunk** | `document_id` (FK), `content`, `chunk_index`, `embedding`, `token_count` |
| **UserQuery** | `user_id`, `query_text`, `answer`, `confidence_score`, `found_in_documents`, `is_gap`, `used_chunk_ids` (JSON) |

**Qdrant collection `sics_chunks`:** vector (384-dim) + payload with `security_tag`, `text`, `filename`, `chunk_id`, `document_id`.

### admin-service — sics_admin (SQLAlchemy / PostgreSQL)

| Model | Key Fields |
|-------|------------|
| **AuditLog** | `id` (UUID), `user_id`, `action`, `resource_type`, `resource_id`, `changes` (JSON), `reason`, `ip_address` |
| **GapAnalysis** | `total_queries`, `gap_queries`, `gap_percentage`, `top_gaps` (JSON), `by_clearance` (JSON) |
| **AnalyticsSnapshot** | `period`, `total_users`, `active_users`, `total_queries`, `avg_query_confidence` |
| **SystemHealth** | Service status booleans, CPU/memory/disk usage, error rates |

### social-service — sics_social (Prisma / PostgreSQL)

| Model | Key Fields |
|-------|------------|
| **Channel** | `name`, `is_private`, `clearance_required` (1–4), `created_by_user_id` |
| **Message** | `conversationId` (nullable), `channelId` (nullable), `senderId`, `type` (TEXT/CITATION/GAP_NOTIFICATION/SYSTEM), `content`, `citation_data` (JSON) |
| **Conversation** | DM conversations with participants via `UserConversation` join table |
| **GapNotification** | `channelId` (FK), `gap_id` (UUID ref to admin-service), `theme` |

---

## Environment Variables

| Variable | Services | Default | Description |
|----------|----------|---------|-------------|
| `JWT_SECRET` | all | `your-shared-jwt-secret-min-32-chars` | Shared HMAC secret for JWT validation |
| `INTERNAL_SERVICE_TOKEN` | auth, admin, social | `sics-internal-token-dev` | Token for inter-service auth |
| `GEMINI_API_KEY` | rag | — | Google Gemini API key |
| `ADMIN_BOOTSTRAP_EMAIL` | auth | — | Initial admin email |
| `ADMIN_BOOTSTRAP_PASSWORD` | auth | — | Initial admin password |
| `ADMIN_SERVICE_URL` | auth | `http://admin-service:8002` | Auth → Admin audit events |
| `CHUNK_SIZE` | rag | `1024` | Document chunk size in characters |
| `GENERATION_MAX_TOKENS` | rag | `8192` | Max LLM output tokens |
| `EMBEDDING_MODEL` | rag | `all-MiniLM-L6-v2` | Sentence-transformers model |
| `GAP_CONFIDENCE_THRESHOLD` | rag | `0.7` | Confidence below which queries are flagged as gaps |
| `MIN_CONTEXT_SIMILARITY` | rag | `0.35` | Minimum similarity score for context retrieval |

---

## Modules

| Module | Points | Justification |
|--------|--------|---------------|
| **Backend as microservices** (Major) | 2 | Four independent services, each with its own language, framework, database, and Docker container |
| **Use a framework for both frontend and backend** (Major) | 2 | Express, FastAPI, NestJS/Express on backend; React on frontend |
| **Use a frontend framework** (Minor) | 1 | React 18 + TypeScript SPA with routing, state management, and dual WebSocket integration |
| **Use a backend framework** (Minor) | 1 | Express 5, FastAPI across four services |
| **Implement real-time features using WebSockets** (Major) | 2 | LLM responses streamed token-by-token; group and private chat delivered via Socket.IO |
| **Allow users to interact with other users** (Major) | 2 | Private chat, clearance-gated channels, user directory, citation sharing |
| **Standard user management and authentication** (Major) | 2 | Registration, login, profile management, avatar upload, TOTP 2FA, password change |
| **Use an ORM for the database** (Minor) | 1 | Prisma (Node services) + SQLAlchemy (Python services) with migrations |
| **Implement a complete 2FA system** (Minor) | 1 | Full TOTP flow: QR code, authenticator verification, login enforcement for Admins |
| **Advanced permissions system** (Major) | 2 | Dual-axis: `role` governs API access; `clearance_level` governs document chunks AND channel membership |
| **Implement a complete RAG system** (Custom Major) | 2 | Full pipeline: ingestion → semantic chunking → local embedding → hybrid retrieval → security filtering → re-ranking → LLM generation with citations |
| **User activity analytics and insights dashboard** (Minor) | 1 | Admin dashboard with query volume, gap trends, coverage metrics, system health |
| **A complete notification system** (Minor) | 1 | WebSocket push for ingestion status, gap notifications, toast notifications |

**Total: 21 points** (14 mandatory + 7 bonus)

---

## How AI Was Used

AI assistance (Claude) was used as an engineering productivity tool throughout the project:

- **Architecture review**: validating microservice boundaries, inter-service communication contracts, and the clearance-gating model
- **Boilerplate acceleration**: generating FastAPI router skeletons, SQLAlchemy schema drafts, Prisma migration additions, Express middleware templates
- **Debugging**: diagnosing Qdrant payload filter syntax, streaming endpoint issues, cross-service JWT validation edge cases, Gemini API quota management
- **Iterative refinement**: semantic chunking algorithm design, prompt engineering for anti-hallucination guardrails, confidence scoring formula tuning
- **Documentation**: drafting this README from the project manifesto and codebase structure

All AI-generated code was reviewed, understood, tested, and modified before inclusion.

---

## License

[To be determined]
