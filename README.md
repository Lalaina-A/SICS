# SICS — Secure Intelligence Collective System

## Description

**SICS** is a sovereign RAG (Retrieval-Augmented Generation) platform designed for organizations that need to query their internal knowledge base securely, collaborate on findings in real time, and track knowledge gaps — all while enforcing strict hierarchical access control across a polyglot microservice architecture.

### Goal

The goal is to deliver a production-grade, security-first document intelligence system where every answer is grounded in verified internal sources, every access is audited, knowledge gaps are automatically surfaced, and teams can act on what they discover together — closing the full loop from *query* to *discussion* to *resolution*.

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

The **Collaboration Layer** (`social-service`) is not a standalone chat bolted onto a RAG tool — it is the operational space where teams act on what the intelligence engine surfaces. A knowledge gap detected by the system triggers a group channel notification. A RAG answer can be forwarded directly into a conversation as a structured citation message with its source references intact. Clearance levels govern not only which documents a user can query, but also which channels they can join.

### Project Overview

SICS is built as a **polyglot microservice architecture** — each service is an independent process with its own language, framework, database, and Docker container, communicating over a shared internal network behind an Nginx API Gateway.

```
             ┌──────────────────────────────────────────────────────┐
             │                  Nginx API Gateway                    │
             │          (reverse proxy + TLS termination)            │
             └──┬─────────────┬──────────────┬──────────────┬───────┘
                │             │              │              │
    ┌───────────▼──┐  ┌───────▼──────┐  ┌───▼──────────┐  ┌▼────────────────┐
    │ auth-service │  │ rag-service  │  │admin-service │  │ social-service  │
    │ Node/Express │  │Python/FastAPI│  │Python/FastAPI│  │ NestJS/Socket.IO│
    │ + Prisma ORM │  │+ PostgreSQL  │  │+ PostgreSQL  │  │ + Prisma ORM    │
    │ + PostgreSQL │  │+ Qdrant      │  └──────────────┘  │ + PostgreSQL    │
    └──────────────┘  └──────────────┘                    └─────────────────┘
                               ┌──────────┐
                               │ frontend │
                               │Vite+React│
                               └──────────┘
```

**Services at a glance:**

| Service | Language / Framework | Responsibility |
|---------|---------------------|----------------|
| `auth-service` | Node.js + Express + TypeScript + Prisma | Registration, login, JWT, refresh tokens, TOTP 2FA, RBAC |
| `rag-service` | Python 3.11 + FastAPI + SQLModel | Document ingestion, hybrid vector search, LLM generation, streaming |
| `admin-service` | Python 3.11 + FastAPI + SQLModel | Gap Analysis, analytics dashboard, audit logs, feedback |
| `social-service` | NestJS + TypeScript + Socket.IO + Prisma | Private chat, group channels, citation sharing, gap notifications |
| `frontend` | Vite + React + TypeScript | SPA: RAG chat, collaboration layer, document manager, admin dashboard |
| `nginx` | Nginx | API Gateway, reverse proxy, TLS termination |

### Key Features

- **Security-first RAG**: every retrieved chunk is filtered by the user's clearance level *before* being sent to the LLM — the model never sees documents the user is not authorized to read
- **Clearance-gated collaboration**: group channels inherit clearance level requirements — a Level 3 channel is invisible to Level 1 and 2 users; the same access model governs both knowledge and conversation
- **Citation forwarding**: RAG answers can be shared directly into any conversation as a structured message preserving the answer text, confidence score, and source document references
- **Gap-triggered notifications**: when the admin-service detects a knowledge gap, it pushes a structured notification to a relevant group channel via the social-service in real time
- **Role-Based Access Control (RBAC)**: three roles (Admin, Manager, User) combined with four numeric clearance levels, enforced in `auth-service` and propagated via JWT claims to every service
- **Mandatory 2FA for Admins**: TOTP-based two-factor authentication enforced at login
- **Audit Trail**: immutable cross-service log of every document access, query, message, and administrative action
- **Multi-format ingestion**: PDF, DOCX, and TXT via IBM Docling for semantic chunking
- **Hybrid search**: dense vector search (sentence-transformers) + sparse BM25, re-ranked by a Cross-Encoder
- **Streaming responses**: real-time LLM answer generation over WebSockets
- **Gap Analysis**: automatic detection and logging of low-confidence queries (< 0.7)
- **Feedback loop**: users rate answers for future RLHF fine-tuning
- **Polyglot architecture**: Node.js for auth, Python for AI/ML, NestJS for real-time collaboration — each language where it has the most leverage

---

## Instructions

### Prerequisites

**Required:**

- Docker + Docker Compose v2
- GNU Make
- A Google Gemini API key ([get one here](https://aistudio.google.com/app/apikey))

**Optional (for local development without Docker):**

- Node.js 20+ and npm 10+ (`auth-service`, `social-service`, `frontend`)
- Python 3.11 via `pyenv` (`rag-service`, `admin-service`)
- `uv` package manager: `pip install uv`

### Configuration

Copy the example environment file and fill in your values:

```bash
cp .env.example .env
```

Key variables in `.env`:

```env
# ── auth-service ─────────────────────────────────────────
AUTH_DATABASE_URL=postgresql://sics_auth:password@auth-db:5432/sics_auth
JWT_SECRET=your-shared-jwt-secret-min-32-chars
JWT_ACCESS_EXPIRES_IN=30m
JWT_REFRESH_EXPIRES_IN=7d

# ── rag-service ───────────────────────────────────────────
RAG_DATABASE_URL=postgresql+asyncpg://sics_rag:password@rag-db:5432/sics_rag
QDRANT_HOST=qdrant
QDRANT_PORT=6333
GEMINI_API_KEY=your-gemini-api-key
EMBEDDING_MODEL=all-MiniLM-L6-v2
GAP_CONFIDENCE_THRESHOLD=0.7

# ── admin-service ─────────────────────────────────────────
ADMIN_DATABASE_URL=postgresql+asyncpg://sics_admin:password@admin-db:5432/sics_admin
SOCIAL_SERVICE_INTERNAL_URL=http://social-service:3002

# ── social-service ────────────────────────────────────────
SOCIAL_DATABASE_URL=postgresql://sics_social:password@social-db:5432/sics_social

# ── shared (read by all services) ────────────────────────
JWT_SECRET=your-shared-jwt-secret-min-32-chars
ADMIN_BOOTSTRAP_EMAIL=admin@yourorg.com
ADMIN_BOOTSTRAP_PASSWORD=change-me-on-first-login
```

> **Security note:** `JWT_SECRET` is the only value shared between services. All services validate incoming JWTs independently — each reads `role` and `clearance_level` claims from the token directly with no central token relay.

### Run The Project (Recommended)

From repository root:

```bash
make run
```

This builds all service images and starts the full stack in dependency order (databases → Qdrant → services → frontend).

If you need to create the initial admin account, run the bootstrap once (manually) after setting `ADMIN_BOOTSTRAP_EMAIL` and `ADMIN_BOOTSTRAP_PASSWORD`:

```bash
docker compose exec auth-service npm run bootstrap:admin
```

**Access points:**

| Endpoint | URL |
|----------|-----|
| Frontend | `http://localhost:3000` |
| API Gateway (HTTP) | `http://localhost:8080` |
| API Gateway (HTTPS) | `https://localhost:8443` |
| auth-service | `http://localhost:3001` |
| social-service | `http://localhost:3002` |
| rag-service + docs | `http://localhost:8001/docs` |
| admin-service + docs | `http://localhost:8002/docs` |
| Qdrant dashboard | `http://localhost:6334` |

### Useful Commands

```bash
make help              # List all commands
make run               # Build and start all services
make stop              # Stop all services
make restart           # Restart all services
make logs              # Tail all service logs
make logs-auth         # auth-service logs only
make logs-rag          # rag-service logs only
make logs-admin        # admin-service logs only
make logs-social       # social-service logs only
make migrate           # Run all database migrations
make test              # Run all test suites
make clean             # Remove containers and volumes
make ingest FILE=path/to/doc.pdf LEVEL=2
```

### Alternative (without Make)

```bash
docker compose up -d --build
docker compose logs -f --tail=200
docker compose down --remove-orphans
```

### Service-level Development (without Docker)

**auth-service:**
```bash
cd auth-service && npm install
npx prisma migrate dev
npm run dev && npm test
```

**social-service:**
```bash
cd social-service && npm install
npx prisma migrate dev
npm run start:dev
npm test && npm run test:e2e
```

**rag-service / admin-service:**
```bash
cd rag-service   # or admin-service
pyenv local 3.11 && uv sync
uv run alembic upgrade head
uv run uvicorn src.main:app --reload --port 8001
uv run pytest
```

**frontend:**
```bash
cd frontend && npm install
npm run dev && npm run build && npm run lint
```

---

## Team Information

| Member | Primary Role | Responsibilities |
|--------|-------------|------------------|
| [your_login] | Full-Stack Developer / Architect | Sole developer. Designs and implements the entire system: microservice architecture, auth-service (Node.js/Express, adapted), rag-service (Python/FastAPI), admin-service (Python/FastAPI), social-service (NestJS, adapted), Nginx gateway, frontend (React/Vite), all database schemas, Docker Compose orchestration, documentation, and testing. |

---

## Project Management

### Work Organization

- Architecture designed upfront via a technical manifesto before writing any code
- Work sequenced by service: `auth-service` → `rag-service` → `admin-service` → `social-service` → `frontend` → cross-service integration
- Each service independently developed, containerized, and tested before inter-service wiring
- ADRs (Architecture Decision Records) maintained in `/docs/adr/`

### Management Tools

- Git + GitHub for version control and issue tracking
- Linear for sprint and task management

### Branch Organization

| Branch | Purpose |
|--------|---------|
| `main` | Stable, always deployable |
| `auth-service` | Auth service adaptation |
| `rag-service` | RAG pipeline development |
| `admin-service` | Analytics and gap analysis |
| `social-service` | Collaboration layer development |
| `frontend` | React SPA development |
| `integration` | Cross-service integration testing |
| `infra` | Docker, Nginx, CI configuration |

---

## Technical Stack

### Frontend

| Technology | Purpose |
|------------|---------|
| React 18 + TypeScript | Component-based SPA |
| Vite 5 | Dev server and bundler |
| TanStack Query | Server state, caching, background refetches |
| Zustand | Client state (auth session, chat state, active channel) |
| shadcn/ui + Tailwind CSS | UI components and styling |
| Recharts | Dashboard data visualizations |
| socket.io-client | WebSocket for both LLM streaming and real-time chat |

### Backend — auth-service (Node.js)

| Technology | Purpose |
|------------|---------|
| Node.js 20 + TypeScript | Runtime |
| Express 5 | HTTP framework |
| Prisma ORM | Schema-driven DB access and migrations |
| PostgreSQL 16 | Users, roles, clearance levels, tokens |
| jsonwebtoken | JWT signing and verification |
| bcrypt | Password hashing |
| speakeasy + qrcode | TOTP 2FA and QR code generation |
| zod | Request validation |
| helmet + express-rate-limit | Security middleware |

**Why Node.js for auth:** I/O-bound and stateless — Node.js excels here. Adapted from an existing tested Express/Prisma implementation. Key additions: `clearance_level` schema field, extended JWT claims (`role`, `clearance_level`), TOTP enforcement middleware.

### Backend — rag-service (Python)

| Technology | Purpose |
|------------|---------|
| Python 3.11 + uv | Runtime and package management |
| FastAPI | Async REST + WebSocket API |
| SQLModel + Alembic | ORM and migrations |
| PostgreSQL 16 | Document metadata, chunk index, query logs |
| Qdrant | Vector store |
| LangChain | LLM orchestration |
| google-generativeai | Gemini API client |
| sentence-transformers | Local embeddings (all-MiniLM-L6-v2) |
| rank_bm25 | BM25 sparse retrieval |
| sentence-transformers (cross-encoder) | Re-ranking |
| docling (IBM) | Document parsing and semantic chunking |
| httpx | Async HTTP client |
| python-multipart | File upload handling |

**Why Python for RAG:** the entire ML/AI ecosystem is Python-first. Implementing this in any other language would mean rewriting mature libraries or wrapping them via FFI — unacceptable for a security-critical pipeline.

### Backend — admin-service (Python)

| Technology | Purpose |
|------------|---------|
| Python 3.11 + uv | Runtime and package management |
| FastAPI | REST API |
| SQLModel + Alembic | ORM and migrations |
| PostgreSQL 16 | Audit logs, knowledge gaps, feedback |
| APScheduler | Scheduled gap aggregation jobs |
| httpx | Internal calls to social-service |

**Why separate:** analytics queries are read-heavy and long-running. Isolating them prevents a slow dashboard query from blocking RAG inference.

### Backend — social-service (NestJS)

| Technology | Purpose |
|------------|---------|
| Node.js 20 + TypeScript | Runtime |
| NestJS | Modular framework with DI and WebSocket gateways |
| Socket.IO | Real-time bidirectional communication |
| Prisma ORM | Schema-driven DB access and migrations |
| PostgreSQL 16 | Conversations, messages, channels, memberships |
| class-validator + class-transformer | DTO validation |

**Why NestJS for social:** Socket.IO rooms and namespaces map directly onto channels and conversations. NestJS WebSocket guards make clearance-gated room admission clean and testable. Adapted from an existing NestJS/Socket.IO social implementation, with SICS-specific additions: clearance-gated channels, `CitationMessage` type, internal gap notification endpoint.

**Why separate from rag-service:** real-time chat (many small, frequent events) and RAG inference (few large, expensive operations) have opposite load profiles. Separating them allows independent scaling and prevents a chat storm from degrading inference throughput.

### Databases

| Database | Owner | Purpose |
|----------|-------|---------|
| `sics_auth` (PostgreSQL) | auth-service | Users, roles, clearance levels, refresh tokens, TOTP secrets |
| `sics_rag` (PostgreSQL) | rag-service | Document metadata, chunk index, query logs |
| `sics_admin` (PostgreSQL) | admin-service | Audit logs, knowledge gaps, feedback, analytics aggregates |
| `sics_social` (PostgreSQL) | social-service | Conversations, channels, messages, memberships |
| Qdrant | rag-service | Vector embeddings + security-tagged chunk payloads |

**One database per service** — services never query each other's database. Cross-service data flows exclusively via internal HTTP calls or WebSocket events to the owning service's API.

### Infrastructure

| Technology | Purpose |
|------------|---------|
| Docker + Docker Compose | All services and databases containerized |
| Nginx | Path-based API routing, TLS termination, rate limiting |
| Qdrant (Docker) | Standalone vector database |

### Major Technical Choices — Justification

**Polyglot microservices:** Node.js for auth (I/O-bound, existing codebase), NestJS for real-time collaboration (WebSocket gateway model, existing codebase), Python for AI workloads (ML ecosystem). Right language per domain — engineering discipline, not complexity for its own sake.

**Clearance-gated channels:** the same `clearance_level` JWT claim that filters Qdrant chunks also gates Socket.IO room admission in the social-service. One access model, enforced consistently across intelligence and collaboration layers.

**Citation messages as a first-class type:** forwarding a RAG answer into a conversation stores it as a structured `CitationMessage` (answer, confidence, source chunk array) — not plain text. Knowledge provenance travels with the conversation.

**Gap → channel notification loop:** admin-service calls a social-service internal HTTP endpoint (fire-and-forget with timeout) when a gap is detected. A social-service outage does not block gap detection. The gap record stores the `notified_channel_id` for traceability.

**Shared JWT secret:** each service validates the token independently using the shared HMAC secret, reading claims directly. No central token relay, no single point of failure.

**Local embeddings:** documents never leave the server for embedding. Only the generation step (Gemini) sends externally, and only security-filtered context — never raw documents.

**Qdrant native filtering:** `security_tag <= clearance_level` runs inside the vector query. Unauthorized chunks are never fetched regardless of downstream state.

---

## Database Schema

### auth-service — sics_auth (Prisma / PostgreSQL)

```
+-------------------------+
| users                   |
|-------------------------|
| id (PK, UUID)           |
| email (UQ)              |
| hashed_password         |
| full_name               |
| role (ENUM)             |  ← ADMIN | MANAGER | USER
| clearance_level (INT)   |  ← 1 to 4
| is_2fa_enabled (BOOL)   |
| totp_secret (nullable)  |
| is_active (BOOL)        |
| created_at, updated_at  |
+----------+--------------+
           |
           | 1:N ──> refresh_tokens (user_id FK, token_hash UQ)
           | 1:N ──> login_attempts (user_id FK)
```

Enums: `Role`: `ADMIN | MANAGER | USER`

### rag-service — sics_rag (SQLModel / PostgreSQL)

```
+-------------------------+      +---------------------------+
| documents               | 1:N  | chunks (metadata only)    |
|-------------------------|----->|---------------------------|
| id (PK, UUID)           |      | id (PK, UUID)             |
| filename                |      | document_id (FK)          |
| file_type (ENUM)        |      | qdrant_point_id (UQ)      |
| security_tag (INT)      |      | chunk_index (INT)         |
| uploaded_by_user_id     |      | page_number (nullable)    |
| ingested_at, status     |      | security_tag (INT)        |
+-------------------------+      +---------------------------+

+---------------------------+
| query_logs                |
|---------------------------|
| id (PK, UUID)             |
| user_id                   |  ← JWT claim, no DB FK
| query_text                |
| answer_text               |
| confidence_score (FLOAT)  |
| source_chunk_ids (JSONB)  |
| created_at                |
+---------------------------+
```

Enums: `DocumentFileType`: `PDF | DOCX | TXT` — `DocumentStatus`: `PENDING | INGESTING | READY | FAILED`

#### Qdrant — collection: `sics_chunks`

```json
{
  "id": "uuid",
  "vector": [0.034, -0.112, "... 384 dimensions"],
  "payload": {
    "document_id": "uuid", "chunk_id": "uuid",
    "security_tag": 2, "text": "...",
    "filename": "policy_v3.pdf", "page_number": 4, "chunk_index": 12
  }
}
```

Filter enforced at query time:
```python
Filter(must=[FieldCondition(key="security_tag", range=Range(lte=user.clearance_level))])
```

### admin-service — sics_admin (SQLModel / PostgreSQL)

```
+---------------------------+
| knowledge_gaps            |
|---------------------------|
| id (PK, UUID)             |
| query_log_id              |  ← rag-service UUID, no DB FK
| user_id                   |  ← JWT claim
| detected_theme (TEXT)     |
| confidence_score (FLOAT)  |
| resolution_status (ENUM)  |
| notified_channel_id       |  ← social-service channel UUID, nullable
| created_at                |
+---------------------------+

+---------------------------+    +---------------------------+
| feedbacks                 |    | audit_logs                |
|---------------------------|    |---------------------------|
| id, query_log_id, user_id |    | id, user_id (nullable)    |
| rating (INT 1–5)          |    | service (TEXT)            |
| comment (nullable)        |    | action, resource_type     |
| created_at                |    | resource_id, ip_address   |
+---------------------------+    | created_at                |
                                 +---------------------------+
```

Enums: `GapResolutionStatus`: `OPEN | IN_PROGRESS | RESOLVED`

### social-service — sics_social (Prisma / PostgreSQL)

```
+-------------------------+        +-------------------------+
| channels                |  1:N   | channel_members         |
|-------------------------|------->|-------------------------|
| id (PK, UUID)           |        | channel_id (FK)         |
| name                    |        | user_id                 |
| description (nullable)  |        | joined_at               |
| is_private (BOOL)       |        | UQ(channel_id, user_id) |
| clearance_required(INT) |← 1–4  +-------------------------+
| created_by_user_id      |
| created_at              |
+----------+--------------+
           | 1:N ──> messages (channel_id FK)

+-----------------------+   N:M via UserConversation   +-------------------+
| conversations (DMs)   |<---------------------------->| messages          |
|-----------------------|                              |-------------------|
| id (PK, UUID)         |                              | id (PK, UUID)     |
| created_at            |                              | conversation_id   |
+-----------------------|                              |   (FK, nullable)  |
  PK(user_id,           |                              | channel_id        |
  conversation_id)      |                              |   (FK, nullable)  |
                                                       | sender_id         |
                                                       | type (ENUM)       |
                                                       | content (TEXT)    |
                                                       | citation_data     |
                                                       |   (JSONB,nullable)|
                                                       | created_at        |
                                                       +-------------------+

+---------------------------+      +-----------------------+
| gap_notifications         |      | friendships           |
|---------------------------|      |-----------------------|
| id (PK, UUID)             |      | id (PK, UUID)         |
| channel_id (FK)           |      | sender_id             |
| gap_id (UUID, no DB FK)   |      | receiver_id           |
| theme (TEXT)              |      | status (ENUM)         |
| sent_at                   |      | UQ(sender,receiver)   |
+---------------------------+      +-----------------------+
```

Enums: `MessageType`: `TEXT | CITATION | GAP_NOTIFICATION | SYSTEM`
`FriendshipStatus`: `PENDING | ACCEPTED | BLOCKED | REJECTED`

> **Citation message — `citation_data` JSONB:**
> ```json
> {
>   "query": "What is the data retention policy?",
>   "answer": "According to document X, retention is 5 years...",
>   "confidence": 0.91,
>   "sources": [
>     { "chunk_id": "uuid", "filename": "policy_v3.pdf", "page": 4 }
>   ]
> }
> ```

---

## Features List

| Feature | Description | Service | Member(s) |
|---------|-------------|---------|-----------|
| User Registration | Email + password signup with bcrypt hashing | auth-service | [your_login] |
| JWT Authentication | Access (30min) + refresh (7d) token lifecycle with revocation | auth-service | [your_login] |
| TOTP 2FA | QR code setup, TOTP verification, enforced for Admins | auth-service | [your_login] |
| RBAC | Role + clearance_level (1–4) propagated via JWT claims | auth-service | [your_login] |
| PDF Ingestion | Semantic chunking via IBM Docling | rag-service | [your_login] |
| DOCX Ingestion | Semantic chunking via IBM Docling | rag-service | [your_login] |
| TXT Ingestion | Chunking of plain text files | rag-service | [your_login] |
| Security Tagging | Clearance level assigned per chunk at indexation | rag-service | [your_login] |
| Vectorization | all-MiniLM-L6-v2 embeddings stored locally in Qdrant | rag-service | [your_login] |
| Hybrid Search | Dense + BM25 merged via Reciprocal Rank Fusion | rag-service | [your_login] |
| Native Security Filtering | Qdrant payload filter inside the vector query | rag-service | [your_login] |
| Cross-Encoder Re-ranking | Second-pass relevance scoring before LLM context | rag-service | [your_login] |
| Streaming Generation | Gemini streamed token-by-token over WebSocket | rag-service | [your_login] |
| Cited Answers | Source chunk IDs and filenames with every answer | rag-service | [your_login] |
| Query History | Full query + answer + confidence + chunks logged | rag-service | [your_login] |
| Gap Analysis | Auto-detect confidence < 0.7, classify themes | admin-service | [your_login] |
| Gap Channel Notifications | Detected gaps push to group channels in real time | admin → social | [your_login] |
| Admin Dashboard | Gap trends, coverage, feedback, query volume | admin-service | [your_login] |
| Audit Trail | Immutable cross-service log of all actions | admin-service | [your_login] |
| Feedback Loop | 1–5 star rating + comment on each RAG answer | admin-service | [your_login] |
| Document Management | Upload, list, delete with clearance enforcement | rag-service | [your_login] |
| Private Chat (DMs) | One-to-one conversations with persistent history | social-service | [your_login] |
| Group Channels | Clearance-gated channels with real-time Socket.IO | social-service | [your_login] |
| Citation Forwarding | Forward RAG answer as structured citation message | social-service | [your_login] |
| Friendship System | Request, accept, reject, block relationships | social-service | [your_login] |
| API Gateway | Nginx routing, TLS, rate limiting per service | nginx | [your_login] |
| React SPA | Login, TOTP setup, RAG chat, collaboration, dashboard | frontend | [your_login] |
| Streaming Chat UI | Real-time tokens with inline citation cards | frontend | [your_login] |

---

## Modules

| Module | Points | Justification |
|--------|--------|---------------|
| **Backend as microservices** (Major) | 2 | Four independent backend services (`auth-service` Node.js, `rag-service` Python, `admin-service` Python, `social-service` NestJS), each with its own language, framework, dedicated database, and Docker container. Services communicate via HTTP APIs and internal events only. No shared databases. |
| **Use a framework for both frontend and backend** (Major) | 2 | Express (auth), FastAPI (rag + admin), NestJS (social) on the backend; React on the frontend. Three distinct backend frameworks across the fleet. |
| **Use a frontend framework** (Minor) | 1 | React 18 + TypeScript SPA with routing, state management, and dual WebSocket integration (RAG streaming + real-time chat). |
| **Use a backend framework** (Minor) | 1 | Express 5, FastAPI, and NestJS across four services — three production-grade backend frameworks. |
| **Implement real-time features using WebSockets** (Major) | 2 | LLM responses streamed token-by-token (rag-service WebSocket). Group and private chat delivered in real time via Socket.IO (social-service). Gap detection notifications pushed to channels. Connection/disconnection handled gracefully across all services. |
| **Allow users to interact with other users** (Major) | 2 | Private chat (DMs), clearance-gated group channels, friendship system (request/accept/reject/block), user profiles with online status, citation sharing. Full real-time social graph. |
| **Standard user management and authentication** (Major) | 2 | Registration, login, profile management, avatar upload, user directory, online status, TOTP 2FA enforced for Admins. |
| **Use an ORM for the database** (Minor) | 1 | Prisma in auth-service and social-service; SQLModel (SQLAlchemy-backed) in rag-service and admin-service. All schemas managed via migrations. |
| **Implement a complete 2FA system** (Minor) | 1 | Full TOTP flow: QR code generation, authenticator app scanning, verification endpoint, login enforcement for Admin-role accounts. |
| **Implement remote authentication with OAuth 2.0** (Minor) | 1 | Google OAuth 2.0 authorization code flow with PKCE in auth-service alongside email/password. |
| **Advanced permissions system** (Major) | 2 | Dual-axis access control: `role` governs API access; `clearance_level` governs document chunk visibility (enforced inside Qdrant) *and* group channel membership (enforced in Socket.IO WebSocket guard). One consistent model across both layers. |
| **Implement a complete RAG system** (Custom Major) | 2 | Full pipeline: multi-format ingestion (Docling) → semantic chunking → local embedding → hybrid retrieval (dense + BM25 + RRF) → native security filtering → cross-encoder re-ranking → streaming Gemini generation with grounding and source citation. |
| **User activity analytics and insights dashboard** (Minor) | 1 | Admin dashboard: query volume over time, gap theme trends, document coverage by clearance level, average confidence, feedback rating distribution. |
| **A complete notification system** (Minor) | 1 | WebSocket push notifications for ingestion completion, knowledge gap detection (pushed to group channels), and admin alerts on confidence degradation. |

**Total: 21 points** (14 mandatory + 7 bonus)

---

## Individual Contributions

### [your_login]

**Role:** Sole Developer / Architect

**auth-service (Node.js — adapted from existing implementation):**
- Extended Prisma schema: `clearance_level` (INT 1–4), `totp_secret`, `is_2fa_enabled` + migration
- Extended JWT payload with `role` and `clearance_level` claims consumed by all downstream services
- TOTP 2FA: QR code generation, verification endpoint, login enforcement middleware for Admin accounts
- Adapted refresh token logic to the SICS security model

**rag-service (Python — built from scratch):**
- FastAPI application with async dependency injection and JWT validation middleware
- Ingestion pipeline: multipart upload → Docling parsing → semantic chunking → security tagging → local embedding (all-MiniLM-L6-v2) → Qdrant storage
- Hybrid retrieval: dense Qdrant cosine + BM25, merged via Reciprocal Rank Fusion
- Native Qdrant payload filter (`security_tag <= clearance_level`) inside the vector query
- Cross-Encoder re-ranking over top-k results before LLM context assembly
- LangChain + Gemini adapter with strict grounding system prompt
- WebSocket streaming endpoint: async generator → token-by-token client delivery
- Confidence score extraction: secondary Gemini self-assessment prompt + retrieval score heuristic fallback
- Query logging with source chunk IDs to `sics_rag`

**admin-service (Python — built from scratch):**
- Gap Analysis: confidence threshold detection, LLM-assisted theme extraction, `KnowledgeGap` persistence
- Gap notification flow: on gap creation, fire-and-forget HTTP call to social-service internal endpoint
- APScheduler nightly job for gap theme aggregation
- Audit trail ingestion endpoint receiving structured events from all four services
- Analytics REST API: time-series query volume, gap trends, coverage metrics, feedback aggregates

**social-service (NestJS — adapted from existing implementation):**
- Extended Prisma schema: `clearance_required` on channels, `CitationMessage` JSONB type, `GapNotification` model, `FriendshipStatus` enum + migrations
- Clearance-gated room admission: NestJS WebSocket guard validates `clearance_level` claim from JWT handshake before admitting socket to channel room
- `CitationMessage` handler: validates and stores forwarded RAG answers with source chunk references
- Internal HTTP endpoint (`POST /internal/gap-notify`): receives gap events from admin-service, emits `GAP_NOTIFICATION` to the target channel via Socket.IO
- Friendship system (request/accept/reject/block) adapted to SICS user model

**Infrastructure:**
- Docker Compose: 4 PostgreSQL instances, Qdrant, 4 backend services, Nginx, frontend container
- Nginx: path-based routing (`/api/auth/*`, `/api/rag/*`, `/api/admin/*`, `/api/social/*`), TLS, rate limiting per prefix
- Makefile: unified developer commands across all services

**Frontend (React):**
- Authentication: login, registration, TOTP setup screen with QR code and verification
- RAG chat: real-time token rendering, inline citation cards, confidence indicator, "Share to channel" button
- Collaboration layer: channel list (filtered by clearance level client-side after server enforcement), real-time group and DM chat, citation message rendering, gap notification banners
- Document manager: upload with clearance level selector, ingestion status badges, delete with confirmation
- Admin dashboard: Recharts charts for gap trends, query volume over time, feedback distribution

**Challenges and resolutions:**

- *Security filtering correctness:* early prototype filtered Qdrant results post-retrieval. Resolved by pushing the filter into the Qdrant query payload — unauthorized chunks are never fetched regardless of downstream state.
- *Clearance-gated Socket.IO rooms:* NestJS WebSocket guards intercept join events and validate `clearance_level` from the JWT in the handshake `auth` header before admitting the socket to the room. Attempted joins above clearance emit an `error` event and are logged to the audit trail.
- *Citation forwarding without coupling services:* the "Share to channel" action in the frontend calls social-service directly, passing citation data from the client state. The rag-service is not involved at runtime — service independence preserved.
- *Gap → channel notification resilience:* admin-service calls social-service via fire-and-forget HTTP with a 2-second timeout. A social-service outage does not block gap detection. The `notified_channel_id` field on `KnowledgeGap` is nullable — gaps are recorded regardless of notification success.
- *Confidence score from Gemini:* Gemini's API does not expose log-probabilities. Secondary lightweight prompt asks the model to self-assess on a 0–1 scale, with a retrieval score distribution heuristic as fallback.
- *Cross-service referential integrity:* IDs spanning service boundaries are plain UUIDs without DB-level foreign keys. Enforced at the application layer with explicit existence checks before writes.

---

## Resources

### Technical References

**auth-service:**
- Express docs: https://expressjs.com
- Prisma docs: https://www.prisma.io/docs
- jsonwebtoken: https://github.com/auth0/node-jsonwebtoken
- speakeasy (TOTP): https://github.com/speakeasyjs/speakeasy

**rag-service / admin-service:**
- FastAPI docs: https://fastapi.tiangolo.com
- SQLModel docs: https://sqlmodel.tiangolo.com
- Alembic docs: https://alembic.sqlalchemy.org
- Qdrant docs: https://qdrant.tech/documentation
- LangChain docs: https://python.langchain.com/docs
- Google Gemini API: https://ai.google.dev/docs
- Docling (IBM): https://ds4sd.github.io/docling
- sentence-transformers: https://www.sbert.net
- uv package manager: https://docs.astral.sh/uv

**social-service:**
- NestJS docs: https://docs.nestjs.com
- NestJS WebSockets: https://docs.nestjs.com/websockets/gateways
- Socket.IO docs: https://socket.io/docs/v4
- Prisma docs: https://www.prisma.io/docs

**Frontend:**
- React docs: https://react.dev
- Vite docs: https://vite.dev
- TanStack Query: https://tanstack.com/query
- shadcn/ui: https://ui.shadcn.com
- Recharts: https://recharts.org

**Architecture and AI/ML:**
- RBAC (NIST): https://csrc.nist.gov/projects/role-based-access-control
- RAG (Lewis et al., 2020): https://arxiv.org/abs/2005.11401
- Hybrid dense + sparse retrieval: https://arxiv.org/abs/2009.07054
- Cross-Encoder re-ranking: https://www.sbert.net/examples/applications/cross-encoder
- Reciprocal Rank Fusion: https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf

### How AI Was Used

AI assistance (Claude) was used as an engineering productivity tool throughout the project:

- **Architecture review**: validating microservice boundaries, inter-service communication contracts, and the clearance-gating model across both the intelligence and collaboration layers
- **Boilerplate acceleration**: generating FastAPI router skeletons, SQLModel schema drafts, Prisma migration additions (`clearance_required`, `CitationMessage`, `GapNotification`), NestJS WebSocket guard templates, and Alembic migration files
- **Debugging**: diagnosing async generator + WebSocket interaction issues, Qdrant payload filter syntax, Socket.IO room guard implementation, and cross-service JWT validation edge cases
- **Documentation**: drafting this README from the project manifesto and codebase structure
- **Test case generation**: suggesting edge cases for clearance-gated channel joins, citation message validation, gap notification failure modes, and security filtering correctness

All AI-generated code was reviewed, understood, tested, and modified before inclusion. No AI-generated code was committed without the author being able to explain and defend every line.

---

## License
