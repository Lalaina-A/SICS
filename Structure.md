# SICS — Complete Architectural Blueprint

> **Secure Intelligence Collaborative System (SICS)**
> Polyglot microservices platform for secure RAG, real-time collaboration, and knowledge-gap tracking with clearance-level access control.

---

## 1. Actor & Use Case Inventory

### 1.1 Actor Definitions

| Actor | Description |
|---|---|
| **Guest (Unauthenticated)** | Any visitor who has not logged in. |
| **Authenticated User (USER role)** | A regular employee who has logged in. |
| **Manager (MANAGER role)** | An employee with elevated privileges (clearance ≥ 3). |
| **Admin (ADMIN role)** | A system administrator with full privileges (clearance 4). |
| **Internal Service** | Another microservice calling internal HTTP endpoints (authenticated via `INTERNAL_SERVICE_TOKEN`). |
| **Cron / Scheduler** | The APScheduler `BackgroundScheduler` running periodic background jobs inside admin-service. |
| **Nginx Gateway** | The reverse proxy that terminates TLS, routes traffic, and proxies WebSocket upgrades. |

### 1.2 Use Cases Per Actor

#### Guest (Unauthenticated)

| # | Use Case | Entry Point |
|---|---|---|
| G-1 | View health of auth-service | `GET /api/auth/health` |
| G-2 | View health of rag-service | `GET /api/rag/health` |
| G-3 | View health of admin-service | `GET /api/admin/health/` |
| G-4 | Register a new account (if `ALLOW_PUBLIC_REGISTRATION=true`) | `POST /api/auth/register` |
| G-5 | Request password-reset email | `POST /api/auth/request-password-reset` |
| G-6 | Reset password with token | `POST /api/auth/reset-password` |
| G-7 | Verify email with token | `POST /api/auth/verify-email` |
| G-8 | Access the frontend SPA (login / signup pages) | `GET /` via Nginx → Vite dev server |

#### Authenticated User (USER role)

| # | Use Case | Entry Point |
|---|---|---|
| U-1 | Login (email or username + password) | `POST /api/auth/login` |
| U-2 | Complete 2FA verification after login | `POST /api/auth/verify-2fa` |
| U-3 | Refresh access token (cookie-based) | `POST /api/auth/refresh` |
| U-4 | Logout (revoke all refresh tokens) | `POST /api/auth/logout` |
| U-5 | View / edit own profile (username, email, avatar) | `PUT /api/auth/profile` |
| U-6 | Upload avatar image | `POST /api/auth/avatar` (multipart) |
| U-7 | Setup TOTP 2FA (generate secret + QR) | `POST /api/auth/2fa/setup` |
| U-8 | Confirm TOTP 2FA | `POST /api/auth/2fa/confirm` |
| U-9 | Disable 2FA | `POST /api/auth/2fa/disable` |
| U-10 | Get role-change notifications | `GET /api/auth/role-notifications` |
| U-11 | View dashboard (personal stats) | Frontend `/dashboard` |
| U-12 | View own profile page | Frontend `/profile` |
| U-13 | View another user's profile | Frontend `/profile/:userId` |
| U-14 | View employee directory | Frontend `/directory` |
| U-15 | Upload document to RAG | `POST /api/rag/documents/upload` (multipart) |
| U-16 | List own documents | `GET /api/rag/documents/` |
| U-17 | View document details + chunks | `GET /api/rag/documents/:docId`, `GET /api/rag/documents/:docId/chunks` |
| U-18 | Delete own document (or any if uploader) | `DELETE /api/rag/documents/:docId` |
| U-19 | Perform hybrid search across documents | `POST /api/rag/search/` |
| U-20 | Generate RAG answer (non-streaming) | `POST /api/rag/generate` |
| U-21 | Stream RAG answer | `POST /api/rag/stream` |
| U-22 | View own query history & gap analytics | `GET /api/rag/analytics/summary` |
| U-23 | View own knowledge gaps | `GET /api/rag/analytics/gaps` |
| U-24 | View search performance metrics | `GET /api/rag/analytics/search-performance` |
| U-25 | Access RAG Chat UI | Frontend `/rag` |
| U-26 | View query history UI | Frontend `/query-history` |
| U-27 | Create direct-message conversation | `POST /api/social/chat/conversations` |
| U-28 | List own conversations | `GET /api/social/chat/conversations` |
| U-29 | Get messages in conversation | `GET /api/social/chat/:conversationId/messages` |
| U-30 | Send direct message (REST) | Handled via WebSocket `send_message` with `conversationId` |
| U-31 | List available channels (clearance-filtered) | `GET /api/social/chat/channels` |
| U-32 | Join a channel | `POST /api/social/chat/channels/:channelId/join` |
| U-33 | Leave a channel | `POST /api/social/chat/channels/:channelId/leave` |
| U-34 | Get channel messages | `GET /api/social/chat/channels/:channelId/messages` |
| U-35 | Send channel message (REST) | `POST /api/social/chat/channels/:channelId/messages` |
| U-36 | Connect to WebSocket for real-time chat | Socket.IO `/chat` namespace |
| U-37 | Send message via WebSocket | WS event `send_message` |
| U-38 | Typing indicator via WebSocket | WS event `typing` |
| U-39 | Join/leave conversation rooms via WS | WS events `join_conversation`, `leave_channel` |
| U-40 | Get online users list | `GET /api/social/chat/online` |
| U-41 | Access Chat UI | Frontend `/chat` |
| U-42 | Access Channels UI | Frontend `/channels` |
| U-43 | Setup TOTP 2FA | Frontend `/totp-setup` |

#### Manager (MANAGER role)

All **User** use cases, plus:

| # | Use Case | Entry Point |
|---|---|---|
| M-1 | View admin dashboard (read-only analytics) | Frontend `/admin` (role-gated) |
| M-2 | View audit logs (read-only) | Frontend `/audit-logs` (role-gated) |
| M-3 | View gap analysis dashboard | Frontend `/gaps` (role-gated) |
| M-4 | View feedback viewer | Frontend `/feedback` (role-gated) |
| M-5 | View dashboard overview | `GET /api/admin/dashboard/overview` |
| M-6 | View audit summary | `GET /api/admin/dashboard/audit-summary` |
| M-7 | View gap analysis data | `GET /api/admin/dashboard/gap-analysis` |
| M-8 | View performance data | `GET /api/admin/dashboard/performance` |
| M-9 | List audit logs | `GET /api/admin/audit/logs` |
| M-10 | View audit log details | `GET /api/admin/audit/logs/:logId` |
| M-11 | View audit statistics | `GET /api/admin/audit/stats` |
| M-12 | List gap analyses | `GET /api/admin/analytics/gaps` |
| M-13 | View gap analysis detail | `GET /api/admin/analytics/gaps/:gapId` |
| M-14 | Sync gaps from RAG | `POST /api/admin/analytics/gaps/sync` |
| M-15 | List analytics snapshots | `GET /api/admin/analytics/snapshots` |
| M-16 | Get latest snapshot | `GET /api/admin/analytics/snapshots/latest` |
| M-17 | Capture analytics snapshot | `POST /api/admin/analytics/snapshots/capture` |
| M-18 | Get analytics summary | `GET /api/admin/analytics/summary` |
| M-19 | Check all services health | `GET /api/admin/health/services` |
| M-20 | Get system health metrics | `GET /api/admin/health/system` |
| M-21 | Get health history | `GET /api/admin/health/history` |
| M-22 | Get health alerts | `POST /api/admin/health/alerts` |

#### Admin (ADMIN role)

All **User** and **Manager** use cases, plus:

| # | Use Case | Entry Point |
|---|---|---|
| A-1 | Create user by admin (with employee profile) | `POST /api/auth/admin/users` |
| A-2 | Update user role + clearance | `PUT /api/auth/admin/users/:userId/role` |
| A-3 | Delete user | `DELETE /api/auth/admin/users/:userId` |
| A-4 | List all users | `GET /api/auth/users` |
| A-5 | Get user by ID | `GET /api/auth/users/:userId` |
| A-6 | Get users by IDs (bulk) | `GET /api/auth/users/bulk?ids=...` |
| A-7 | Search users | `GET /api/auth/users/search?query=...` |
| A-8 | Access user management UI | Frontend `/users` (role-gated) |
| A-9 | Cleanup old audit logs | `DELETE /api/admin/audit/logs?days=90` |
| A-10 | Bootstrap initial admin (script) | `npx ts-node src/scripts/bootstrap-admin.ts` |

#### Internal Service (Service-to-Service)

| # | Use Case | Entry Point |
|---|---|---|
| I-1 | Emit gap notification to chat channel | `POST /api/social/internal/chat/gap-notify` |
| I-2 | Internal chat health check | `POST /api/social/internal/chat/health` |
| I-3 | Bulk user lookup for enrichment | `GET /api/auth/users/bulk?ids=...` |

#### Cron / Scheduler (Background)

| # | Use Case | Entry Point |
|---|---|---|
| C-1 | Nightly gap analysis sync from RAG | APScheduler cron job → `GapAnalysisService.fetch_and_store_gaps()` |
| C-2 | Nightly analytics snapshot capture | APScheduler cron job → analytics snapshot endpoint |
| C-3 | Nightly audit log cleanup | APScheduler cron job → audit log retention cleanup |

---

## 2. Full System Architecture & Module Boundaries

### 2.1 Physical Directory Structure

```
SICS/
├── backend/
│   ├── auth_service/          # Node.js / Express / TypeScript  (port 3001)
│   │   ├── src/
│   │   │   ├── index.ts                 # Express app entry point
│   │   │   ├── controllers/
│   │   │   │   └── auth.controller.ts   # HTTP request handlers
│   │   │   ├── services/
│   │   │   │   └── auth.service.ts      # Business logic (JWT, hashing, TOTP)
│   │   │   ├── middleware/
│   │   │   │   ├── auth.middleware.ts    # authenticateToken, authenticate2FAToken, requireRole
│   │   │   │   ├── error.middleware.ts   # AppError class + global errorHandler
│   │   │   │   ├── upload.middleware.ts  # Multer avatar upload (5MB, images only)
│   │   │   │   └── validation.middleware.ts  # Joi validation schemas
│   │   │   ├── routes/
│   │   │   │   └── auth.routes.ts       # All route definitions
│   │   │   ├── utils/
│   │   │   │   └── audit.ts             # Centralized audit helper (emitAuditLog → admin-service)
│   │   │   ├── prisma/
│   │   │   │   └── index.ts             # PrismaClient singleton + re-exported enums
│   │   │   ├── scripts/
│   │   │   │   └── bootstrap-admin.ts   # Initial admin creation script
│   │   │   └── types/
│   │   │       └── index.ts             # TypeScript interfaces (UserDTO, AuthResponse, JwtPayload)
│   │   ├── prisma/
│   │   │   ├── schema.prisma            # Database schema (User, EmployeeProfile, RefreshToken, etc.)
│   │   │   └── migrations/             # 4 migration files
│   │   └── public/avatars/             # Uploaded avatar files
│   │
│   ├── rag_service/           # Python / FastAPI / SQLAlchemy  (port 8001)
│   │   ├── app/
│   │   │   ├── main.py                  # FastAPI app + lifespan + routers
│   │   │   ├── config.py                # Pydantic Settings (env vars)
│   │   │   ├── database.py              # SQLAlchemy engine + session
│   │   │   ├── models/
│   │   │   │   └── __init__.py          # Document, DocumentChunk, UserQuery, RAGSession
│   │   │   ├── routers/
│   │   │   │   ├── search.py            # POST /search/ (hybrid search)
│   │   │   │   ├── rag.py               # POST /generate, POST /stream
│   │   │   │   ├── documents.py         # CRUD for documents + async processing
│   │   │   │   └── analytics.py         # GET /analytics/gaps, /summary, /search-performance
│   │   │   ├── services/
│   │   │   │   ├── __init__.py          # EmbeddingService + VectorSearchService (Qdrant)
│   │   │   │   ├── rag.py               # RAGService (Gemini 2.5 Flash LLM)
│   │   │   │   └── hybrid_search.py     # HybridSearchService (BM25 + RRF)
│   │   │   ├── schemas/
│   │   │   │   └── __init__.py          # Pydantic response/request models
│   │   │   └── utils/
│   │   │       ├── __init__.py          # DocumentProcessor (text extraction, chunking)
│   │   │       └── auth.py              # JWT verification (python-jose)
│   │   └── alembic/                     # DB migrations (SQLAlchemy/Alembic)
│   │
│   ├── admin_service/         # Python / FastAPI / SQLAlchemy  (port 8002)
│   │   ├── app/
│   │   │   ├── main.py                  # FastAPI app + lifespan + scheduler
│   │   │   ├── config.py                # Pydantic Settings
│   │   │   ├── database.py              # SQLAlchemy engine + session
│   │   │   ├── models/
│   │   │   │   └── __init__.py          # AuditLog, GapAnalysis, AnalyticsSnapshot, SystemHealth
│   │   │   ├── routers/
│   │   │   │   ├── analytics.py         # Gap sync, snapshots, summary
│   │   │   │   ├── audit.py             # Audit log CRUD + stats
│   │   │   │   ├── dashboard.py         # Overview, audit-summary, gap-analysis, performance
│   │   │   │   └── health.py            # Service health checks, system metrics, alerts
│   │   │   ├── schemas/
│   │   │   │   └── __init__.py          # Pydantic response/request models
│   │   │   ├── services/
│   │   │   │   ├── gap_analysis.py      # GapAnalysisService
│   │   │   │   ├── health_monitor.py    # HealthMonitorService
│   │   │   │   └── scheduler.py         # SchedulerService (APScheduler)
│   │   │   └── utils/
│   │   │       └── __init__.py
│   │   └── alembic/                     # DB migrations
│   │
│   └── social-service/        # Node.js / NestJS / Prisma  (port 3002)
│       ├── src/
│       │   ├── main.ts                  # NestJS bootstrap
│       │   ├── app.module.ts            # Root module (Config, Throttler, Prisma, Chat)
│       │   ├── app.controller.ts        # Root controller (GET /)
│       │   ├── app.service.ts           # Root service
│       │   ├── auth/
│       │   │   ├── auth.guard.ts        # JWT AuthGuard (CanActivate)
│       │   │   └── auth.decorator.ts    # @CurrentUser() param decorator
│       │   ├── chat/
│       │   │   ├── chat.module.ts       # ChatModule definition
│       │   │   ├── chat.controller.ts   # REST endpoints (conversations, channels, messages)
│       │   │   ├── chat-internal.controller.ts  # Internal endpoints (gap-notify, health)
│       │   │   ├── chat.service.ts      # Business logic (DMs, channels, messages)
│       │   │   ├── chat.gateway.ts      # WebSocket Gateway (Socket.IO, /chat namespace)
│       │   │   └── dto/                 # 5 DTO classes (validated with class-validator)
│       │   └── prisma/
│       │       ├── prisma.module.ts     # Global Prisma module
│       │       └── prisma.service.ts    # PrismaService extends PrismaClient
│       └── prisma/
│           ├── schema.prisma            # Channel, ChannelMember, Conversation, Message, etc.
│           └── migrations/             # 3 migration files
│
├── frontend/                  # React / Vite / MUI / Zustand  (port 5173)
│   ├── src/
│   │   ├── main.tsx                     # ReactDOM entry
│   │   ├── App.tsx                      # Router, theme, sidebar, routes
│   │   ├── api/
│   │   │   └── client.ts               # Axios instance with interceptors (auto-refresh)
│   │   ├── store/
│   │   │   ├── authStore.ts            # Zustand store (login, signup, 2FA, logout)
│   │   │   └── notificationStore.ts    # Zustand store (notifications, unread count)
│   │   ├── components/
│   │   │   ├── Navbar.tsx               # Top navigation bar (legacy)
│   │   │   ├── Sidebar.tsx              # Collapsible sidebar navigation
│   │   │   ├── ProtectedRoute.tsx       # Auth + role gate wrapper
│   │   │   └── sics/                    # Reusable design-system components
│   │   │       ├── index.ts             # Barrel exports
│   │   │       ├── SicsButton.tsx       # Primary / Secondary button
│   │   │       ├── SicsCard.tsx         # Card container
│   │   │       ├── SicsDataTable.tsx    # Generic data table
│   │   │       ├── SicsEmptyState.tsx   # Empty state placeholder
│   │   │       ├── SicsLoadingState.tsx # Loading spinner
│   │   │       ├── SicsPageContainer.tsx # Page layout wrapper
│   │   │       ├── SicsSectionHeader.tsx # Section header with action slot
│   │   │       ├── SicsStatCard.tsx     # Metric stat card
│   │   │       └── SicsStatusChip.tsx   # Status badge chip
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx
│   │   │   ├── SignupPage.tsx
│   │   │   ├── LogoutPage.tsx
│   │   │   ├── Dashboard.tsx
│   │   │   ├── AdminDashboard.tsx
│   │   │   ├── ChatPage.tsx
│   │   │   ├── RAGChat.tsx
│   │   │   ├── DocumentUpload.tsx
│   │   │   ├── DocumentManager.tsx
│   │   │   ├── UserManagement.tsx
│   │   │   ├── UserProfilePage.tsx
│   │   │   ├── ProfilePage.tsx
│   │   │   ├── ChannelsManager.tsx
│   │   │   ├── AuditLogs.tsx
│   │   │   ├── GapAnalysis.tsx
│   │   │   ├── QueryHistory.tsx
│   │   │   ├── FeedbackViewer.tsx
│   │   │   ├── FeedbackSubmitPage.tsx
│   │   │   ├── EmployeeDirectory.tsx
│   │   │   └── TOTPSetup.tsx
│   │   ├── theme/
│   │   │   ├── index.ts                 # Barrel exports
│   │   │   ├── theme.ts                 # MUI createTheme with component overrides
│   │   │   ├── tokens.ts               # Design tokens (colors, typography, spacing)
│   │   │   └── colors.ts               # Semantic color maps (roles, clearance, status)
│   │   └── vite-env.d.ts
│   └── dist/                            # Built production assets
│
├── nginx/
│   ├── Dockerfile                       # nginx:stable-alpine + self-signed SSL
│   └── default.conf                     # Reverse proxy routing config
│
├── monitoring/
│   ├── prometheus/prometheus.yml
│   ├── loki/loki.yml
│   ├── promtail/promtail.yml
│   └── grafana/
│       ├── provisioning/dashboards/dashboards.yml
│       ├── provisioning/datasources/datasources.yml
│       └── dashboards/transcendence-overview.json
│
├── scripts/
│   └── test-docker-stack.sh             # Integration test script
│
├── docker-compose.yml                   # Core stack (4 DBs, Qdrant, 4 services, frontend, nginx)
├── docker-compose.monitoring.yml        # Observability stack (Prometheus, Loki, Promtail, Grafana)
├── Makefile                             # Dev commands (up, down, logs, migrate, test, etc.)
└── .env.example                         # Environment variable template
```

### 2.2 Data Flow — Entry Points to Persistence

```
                         ┌──────────────────────────────────────────┐
                         │           Internet / Browser              │
                         └──────────────┬───────────────────────────┘
                                        │ HTTP/HTTPS (port 80/443)
                                        ▼
                         ┌──────────────────────────────────────────┐
                         │          NGINX GATEWAY (port 80/443)      │
                         │  TLS termination, self-signed cert        │
                         │  Routes:                                  │
                         │    /              → frontend:5173         │
                         │    /api/auth/*    → auth-service:3001     │
                         │    /api/rag/*     → rag-service:8001      │
                         │    /api/admin/*   → admin-service:8002    │
                         │    /api/social/*  → social-service:3002   │
                         │    /avatars/*     → auth-service:3001     │
                         └──┬──────────┬──────────┬──────────┬───────┘
                            │          │          │          │
               ┌────────────┘    ┌─────┘    ┌─────┘    ┌─────┘
               ▼                 ▼          ▼          ▼
   ┌────────────────┐ ┌──────────────┐ ┌──────────┐ ┌────────────────┐
   │  AUTH SERVICE  │ │ RAG SERVICE  │ │  ADMIN   │ │ SOCIAL SERVICE │
   │  (Express)     │ │ (FastAPI)    │ │ SERVICE  │ │  (NestJS)      │
   │  port 3001     │ │ port 8001    │ │(FastAPI) │ │  port 3002     │
   │                │ │              │ │port 8002 │ │                │
   └───────┬────────┘ └──────┬───────┘ └────┬─────┘ └───────┬────────┘
           │                 │              │               │
           ▼                 ▼              ▼               ▼
   ┌────────────┐  ┌──────────────┐ ┌───────────┐ ┌──────────────┐
   │ auth-db    │  │ rag-db       │ │ admin-db  │ │ social-db    │
   │ (PG 16)    │  │ (PG 16)      │ │ (PG 16)   │ │ (PG 16)      │
   │ port 5433  │  │ port 5434    │ │ port 5435 │ │ port 5436    │
   └────────────┘  └──────────────┘ └───────────┘ └──────────────┘
                            │
                     ┌──────┘
                     ▼
              ┌──────────────┐
              │   QDRANT     │
              │ port 6333/64 │
              └──────────────┘
```

### 2.3 Service Dependency Graph

```
auth-service        →  auth-db (Prisma/PostgreSQL)
rag-service         →  rag-db (SQLAlchemy/PostgreSQL) + Qdrant (vector DB)
admin-service       →  admin-db (SQLAlchemy/PostgreSQL)
                     →  rag-service (HTTP: fetch gaps, analytics)
                     →  social-service (HTTP: stats)
                     →  auth-service (HTTP: not directly, shared JWT)
social-service      →  social-db (Prisma/PostgreSQL)
                     →  shared JWT_SECRET with auth-service

frontend            →  All services via Nginx gateway (/api/*)
                     →  Socket.IO WebSocket to social-service (/chat)

Nginx               →  Proxies all HTTP and WebSocket traffic
                     →  SSL terminates here
```

### 2.4 Background Processes

| Process | Location | Trigger | Action |
|---|---|---|---|
| SchedulerService | admin-service `scheduler.py` | APScheduler `BackgroundScheduler` (cron) | Runs nightly jobs |
| Nightly gap sync | admin-service scheduler | Cron trigger (default 02:00 UTC) | Calls `GapAnalysisService.fetch_and_store_gaps()` → hits RAG `/analytics/gaps` |
| Nightly snapshot | admin-service scheduler | Cron trigger | Calls analytics snapshot endpoint, queries RAG + social stats |
| Nightly audit cleanup | admin-service scheduler | Cron trigger | Deletes `AuditLog` rows older than retention days |
| Document async processing | rag-service `documents.py` | `asyncio.create_task()` after upload | Extract text → chunk → embed → index in Qdrant + DB |

### 2.5 State Lifecycles

#### User (auth-service)

```
                    ┌──────────────────────────────────────────┐
                    │              User States                   │
                    └──────────────────────────────────────────┘

[Created] ──email_verified=true──▶ [Active]
     │                                │
     │   email_verified=false         │
     │   (default on register)        ├── is_active=false ──▶ [Deactivated]
     │                                │
     ▼                                ▼
[Registered]  ◀───────────────── [Active]
                    │
                    │  status field (online presence):
                    │
                    ▼
              ONLINE ◀── login / 2FA verify
              OFFLINE ◀── logout
```

**Fields:**
- `status`: `ONLINE` | `OFFLINE` (presence tracking)
- `is_active`: `boolean` (admin can deactivate)
- `email_verified`: `boolean` (set true via verification token)
- `is_2fa_enabled`: `boolean` (set true after TOTP confirm)

**Transitions:**
1. Register → status=ONLINE, is_active=true, email_verified=false
2. Login (no 2FA) → status=ONLINE
3. Login (2FA required) → returns 2FA token, status unchanged
4. 2FA verify → status=ONLINE
5. Logout → status=OFFLINE, all refresh tokens revoked
6. Admin deactivate → is_active=false (login blocked)
7. Admin delete → record removed

#### Document (rag-service)

```
[Upload] ──▶ [processing] ──▶ [completed]
                   │
                   │  error occurs
                   ▼
              [failed]
```

**Fields:**
- `status`: `processing` | `completed` | `failed`
- `processing_phase`: `extracting` | `chunking` | `embedding` | `null`
- `progress_current`, `progress_total`: integer progress tracking

**Transitions:**
1. Upload → status=processing, phase=extracting
2. Text extraction done → phase=chunking
3. Chunking done → phase=embedding
4. All batches indexed → status=completed, phase=null
5. Any exception → status=failed, error_message set

#### Conversation (social-service)

```
[Created] ──(lifecycle is passive; no status field)──▶ [Exists until deleted]
```

Created when 2+ users start a DM. Has `participants` (many-to-many) and `messages`.

#### Channel (social-service)

```
[Created] ──(lifecycle is passive; no status field)──▶ [Exists until deleted]
```

Created by any authenticated user. Has `members`, `messages`, `gap_notifications`. Clearance-gated: `clearance_required` field (1-4).

#### Message (social-service)

```
[Sent] ──(immutable once created)──▶ [Exists]
```

**Types** (enum `MessageType`): `TEXT` | `CITATION` | `GAP_NOTIFICATION` | `SYSTEM`

#### RefreshToken (auth-service)

```
[Created] ──▶ [Active] ──revoke──▶ [Revoked]
                  │
                  │  expires
                  ▼
             [Expired]
```

---

## 2.6 Centralized Audit Trail

Auth-service emits audit events to admin-service via HTTP for centralized storage. This ensures all security-relevant actions (login, logout, register, 2FA, password changes, admin operations) are logged in one place regardless of which service originated them.

**Emission utility:** `auth_service/src/utils/audit.ts`

```typescript
interface AuditPayload {
  user_id: string;
  action: string;           // e.g. 'LOGIN', 'LOGOUT', 'REGISTER', 'ADMIN_USER_CREATE', 'PASSWORD_CHANGE'
  resource_type: string;    // e.g. 'Auth', 'User', '2FA'
  status: 'SUCCESS' | 'FAILURE';
  resource_id?: string;
  reason?: string;
  changes?: Record<string, any>;
}

async function emitAuditLog(payload: AuditPayload): Promise<void>
  // POSTs to ADMIN_SERVICE_URL/api/admin/audit/logs
  // Fire-and-forget: errors are logged but do not block the request
  // Uses INTERNAL_SERVICE_TOKEN for authentication
```

**Events emitted from auth-service controller:**
| Action | Trigger | Status |
|---|---|---|
| `LOGIN` | Successful login (no 2FA) | SUCCESS |
| `LOGOUT` | User logout | SUCCESS |
| `REGISTER` | New user registration | SUCCESS |
| `2FA_SETUP` | 2FA TOTP setup initiated | SUCCESS |
| `2FA_CONFIRM` | 2FA TOTP confirmed | SUCCESS |
| `2FA_DISABLE` | 2FA disabled | SUCCESS |
| `PASSWORD_CHANGE` | User changes own password | SUCCESS/FAILURE |
| `ADMIN_USER_CREATE` | Admin creates user | SUCCESS/FAILURE |
| `ADMIN_ROLE_UPDATE` | Admin changes user role | SUCCESS/FAILURE |
| `ADMIN_USER_DELETE` | Admin deletes user | SUCCESS/FAILURE |
| `ADMIN_PASSWORD_RESET` | Admin resets user password | SUCCESS/FAILURE |
| `ADMIN_2FA_DISABLE` | Admin disables user 2FA | SUCCESS/FAILURE |

**Consumer:** Admin-service `POST /api/admin/audit/logs` stores all events in `sics_admin.audit_logs` table.

**Docker env var:** `ADMIN_SERVICE_URL=http://admin-service:8002` (set in `docker-compose.yml` for auth-service).

---

## 3. Complete Class, Interface, & Schema Registry

### 3.1 Auth Service (TypeScript / Prisma)

#### `src/types/index.ts`

```typescript
interface UserDTO {
  id: string;                     // UUID
  username: string;
  email: string;
  avatar_url: string | null;
  role: Role;                     // 'ADMIN' | 'MANAGER' | 'USER'
  clearance_level: number;        // 1-4
  employee_profile: EmployeeProfileDTO | null;
}

interface EmployeeProfileDTO {
  employee_id: string;
  first_name: string;
  last_name: string;
  display_name: string | null;
  job_title: string | null;
  department: string | null;
  team: string | null;
  phone: string | null;
  office_location: string | null;
  manager_id: string | null;
  hired_at: string | null;
}

interface AuthResponse {
  user: UserDTO;
  token: string;                  // JWT access token
  refreshToken?: string;          // JWT refresh token
  requires2FA?: boolean;
  requiresEmailVerification?: boolean;
}

interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
}

interface JwtPayload {
  userId: string;
  email?: string;
  avatar_url?: string;
  role?: Role;
  clearance_level?: number;
  purpose?: 'access' | '2fa_verification';
  jti?: string;
  exp?: number;
  iat?: number;
}
```

#### `prisma/schema.prisma` — Database Schema

**Enums:**
```prisma
enum Role {
  ADMIN
  MANAGER
  USER
}

enum Status {
  ONLINE
  OFFLINE
}
```

**Models:**

| Model | Table | Fields | Relations |
|---|---|---|---|
| `User` | users | id (UUID PK), username (unique), email (unique), password_hash, role (Role enum), clearance_level (Int 1-4), status (Status enum), is_active (Bool), email_verified (Bool), avatar_url (String?), is_2fa_enabled (Bool), totp_secret (String?), backup_codes_hash (String?), created_at, updated_at | has one EmployeeProfile, has many RefreshToken, has many EmailVerification, has many AuditLog, has many LoginAttempt |
| `EmployeeProfile` | employee_profiles | id (UUID PK), user_id (unique FK→users.id), employee_id, first_name, last_name, display_name?, job_title?, department?, team?, phone?, office_location?, manager_id?, hired_at? | belongs to User |
| `RefreshToken` | refresh_tokens | id (UUID PK), user_id (FK→users.id), token_hash (unique), is_revoked (Bool), expires_at, created_at | belongs to User |
| `EmailVerification` | email_verifications | id (UUID PK), user_id (FK→users.id), token (unique), expires_at, created_at | belongs to User |
| `LoginAttempt` | login_attempts | id (UUID PK), user_id (FK→users.id?), email, ip_address?, user_agent?, success (Bool), created_at | belongs to User (optional) |
| `AuditLog` | audit_logs | id (UUID PK), user_id (FK→users.id), action (String), status (String), reason (String?), timestamp | belongs to User |

#### `src/services/auth.service.ts` — AuthService

```typescript
class AuthService {
  // Interface: RegisterData { username, email, password, role?, clearance_level?, employee_profile? }
  // Interface: EmployeeProfileInput { employee_id, first_name, last_name, display_name?, job_title?, department?, team?, phone?, office_location?, manager_id?, hired_at? }

  async register(data: RegisterData): Promise<AuthResponse>
  async authenticate(emailOrUsername: string, password: string): Promise<AuthResponse>
  async verify2FA(userId: string, totpCode: string): Promise<AuthResponse>
  async setup2FA(userId: string): Promise<{ secret, qrCode, backupCodes }>
  async confirm2FA(userId: string, totpCode: string, secret: string): Promise<{ message, backupCodes }>
  async disable2FA(userId: string, password?: string): Promise<{ message }>
  async storeRefreshToken(userId: string, token: string): Promise<void>
  async refreshAccessToken(refreshToken: string): Promise<{ token, refreshToken, userId }>
  verifyToken(token: string): JwtPayload
  async requestPasswordReset(email: string): Promise<{ message, resetToken }>
  async resetPassword(token: string, newPassword: string): Promise<{ message }>
  async logout(userId: string): Promise<void>
  async verifyEmail(token: string): Promise<{ message }>
  async updateProfile(userId: string, data: { username?, email?, avatar_url? }): Promise<UserDTO>
  async updateAvatar(userId: string, avatar_url: string): Promise<UserDTO>
  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<{ message }>
  async searchUsers(query: string): Promise<UserDTO[]>

  // Private helpers
  private normalizeEmployeeProfile(profile: EmployeeProfileInput): object
  private determineClearanceLevel(role: Role, providedLevel?: number): number
}
```

**Module-level functions:**
```typescript
function signAccessToken(user: UserDTO): string      // JWT with purpose='access', 7d expiry
function signRefreshToken(userId: string): string     // JWT with jti (random UUID), 7d expiry
function hashToken(token: string): string             // SHA-256 hash
function normalizeAvatarUrl(avatarUrl): string | null
function toUserDTO(user: User): UserDTO
```

#### `src/controllers/auth.controller.ts` — AuthController

```typescript
class AuthController {
  async register(req, res): Promise<void>
  async createUserByAdmin(req, res): Promise<void>
  async verifyEmail(req, res): Promise<void>
  async login(req, res): Promise<void>
  async verify2FA(req, res): Promise<void>
  async setup2FA(req, res): Promise<void>
  async confirm2FA(req, res): Promise<void>
  async disable2FA(req, res): Promise<void>
  async refreshToken(req, res): Promise<void>
  async logout(req, res): Promise<void>
  async getUsersList(req, res): Promise<void>
  async getUsersBulk(req, res): Promise<void>
  async getUser(req, res): Promise<void>
  async searchUsers(req, res): Promise<void>
  async getRoleChangeNotifications(req, res): Promise<void>
  async requestPasswordReset(req, res): Promise<void>
  async resetPassword(req, res): Promise<void>
  async updateProfile(req, res): Promise<void>
  async uploadAvatar(req, res): Promise<void>
  async updateUserRole(req, res): Promise<void>
  async deleteUser(req, res): Promise<void>
  async changePassword(req, res): Promise<void>

  private determineClearanceLevelForRole(role: Role): number
}
```

**Module-level helper functions:**
```typescript
function normalizeAvatarUrl(avatarUrl): string | null | undefined
function normalizeUserDto(user: UserDTO): UserDTO
```

#### `src/middleware/auth.middleware.ts`

```typescript
export const authenticateToken: (req, res, next) => Promise<void>
export const authenticate2FAToken: (req, res, next) => Promise<void>
export const requireRole: (allowedRoles: string[]) => (req, res, next) => void
```

#### `src/middleware/error.middleware.ts`

```typescript
export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;
  constructor(message: string, statusCode: number)
}

export const errorHandler: (err, req, res, next) => void
```

#### `src/middleware/upload.middleware.ts`

```typescript
// Multer configuration: storage in memory, 5MB limit, image-only filter
// export const upload: multer.Middleware
```

#### `src/middleware/validation.middleware.ts`

```typescript
// Joi validation schemas + middleware factory
// Schemas: registerSchema, loginSchema, verify2FASchema, setup2FASchema,
//          confirm2FASchema, disable2FASchema, updateProfileSchema,
//          adminCreateUserSchema, roleUpdateSchema, passwordResetRequestSchema,
//          passwordResetSchema
export const validate: (schema: Joi.ObjectSchema) => (req, res, next) => void
```

#### `src/routes/auth.routes.ts` — All Route Definitions

```
GET  /health                                      → healthController (inline)
POST /api/auth/register                           → [registerLimiter, validate(registerSchema)] → register
POST /api/auth/login                              → [loginLimiter, validate(loginSchema)] → login
POST /api/auth/verify-email                       → [validate(verifyEmailSchema)] → verifyEmail
POST /api/auth/verify-2fa                         → [authenticate2FAToken, validate(verify2FASchema)] → verify2FA
POST /api/auth/2fa/setup                          → [authenticateToken] → setup2FA
POST /api/auth/2fa/confirm                        → [authenticateToken, validate(confirm2FASchema)] → confirm2FA
POST /api/auth/2fa/disable                        → [authenticateToken, validate(disable2FASchema)] → disable2FA
POST /api/auth/refresh                            → refreshToken
POST /api/auth/logout                             → [authenticateToken] → logout
GET  /api/auth/profile                            → [authenticateToken] → getProfile (inline)
PUT  /api/auth/profile                            → [authenticateToken, validate(updateProfileSchema)] → updateProfile
POST /api/auth/avatar                             → [authenticateToken, upload.single('avatar')] → uploadAvatar
GET  /api/auth/users                              → [authenticateToken] → getUsersList
GET  /api/auth/users/bulk                         → [authenticateToken] → getUsersBulk
GET  /api/auth/users/search                       → [authenticateToken] → searchUsers
GET  /api/auth/users/:userId                      → [authenticateToken] → getUser
GET  /api/auth/role-notifications                 → [authenticateToken] → getRoleChangeNotifications
POST /api/auth/request-password-reset             → [rateLimit(5/hour)] → requestPasswordReset
POST /api/auth/reset-password                     → [validate(passwordResetSchema)] → resetPassword
POST /api/auth/admin/users                        → [authenticateToken, requireRole(['ADMIN']), validate(adminCreateUserSchema)] → createUserByAdmin
PUT  /api/auth/admin/users/:userId/role           → [authenticateToken, requireRole(['ADMIN']), validate(roleUpdateSchema)] → updateUserRole
DELETE /api/auth/admin/users/:userId              → [authenticateToken, requireRole(['ADMIN'])] → deleteUser
POST /api/auth/change-password                    → [authenticateToken] → changePassword
```

#### `src/prisma/index.ts`

```typescript
// Exports: PrismaClient instance (default export)
// Re-exports: Role, Status, User, and all Prisma types
```

#### `src/scripts/bootstrap-admin.ts`

```typescript
// Standalone script: reads ADMIN_BOOTSTRAP_EMAIL + ADMIN_BOOTSTRAP_PASSWORD from env
// If user exists: promotes to ADMIN (clearance_level=4)
// If user doesn't exist: creates new ADMIN user
// Uses Prisma directly (no Express)
```

### 3.2 RAG Service (Python / SQLAlchemy / Pydantic)

#### `app/models/__init__.py` — SQLAlchemy Models

| Model | Table | Fields | Relationships |
|---|---|---|---|
| `Document` | documents | id (String(36) PK), filename, uploaded_by_id, uploaded_by_clearance (Int), content_type, file_size (Int), clearance_level (Int 1-4), status (String: processing/completed/failed), error_message (Text?), progress_current (Int), progress_total (Int), processing_phase (String?), source_url (String?), document_metadata (JSON), created_at, updated_at | has many DocumentChunk |
| `DocumentChunk` | document_chunks | id (String(36) PK), document_id (FK→documents.id), content (Text), chunk_index (Int), embedding (JSON?), embedding_model (String?), char_count (Int), token_count (Int?), created_at, updated_at | belongs to Document |
| `UserQuery` | user_queries | id (String(36) PK), user_id, user_clearance (Int), query_text (Text), answer (Text?), confidence_score (Float?), found_in_documents (Bool), is_gap (Bool), gap_reason (String?), used_chunk_ids (JSON?), created_at | — |
| `RAGSession` | rag_sessions | id (String(36) PK), user_id, user_clearance (Int), context_documents (JSON?), conversation_history (JSON?), is_active (Bool), created_at, updated_at, expires_at | — |

**Enum:**
```python
class ClearanceLevel(int, enum.Enum):
    PUBLIC = 1
    RESTRICTED = 2
    CONFIDENTIAL = 3
    SECRET = 4
```

#### `app/schemas/__init__.py` — Pydantic Schemas

| Schema | Fields |
|---|---|
| `DocumentMetadata` | tags (List[str]?), keywords (List[str]?), author (str?), source (str?) |
| `DocumentUploadRequest` | clearance_level (int 1-4), metadata (DocumentMetadata?) |
| `DocumentResponse` | id, filename, content_type, file_size, clearance_level, status, chunk_count?, progress_current, progress_total, processing_phase?, error_message?, created_at |
| `ChunkResponse` | id, document_id, content, chunk_index, char_count, token_count?, created_at |
| `SearchQuery` | query (str 1-2000), user_clearance (int 1-4), limit (int 1-50), min_similarity (float 0-1) |
| `SearchResult` | chunk_id, document_id, filename, content, similarity_score, chunk_index |
| `SearchResponse` | query, results (List[SearchResult]), total_results, processing_time_ms |
| `RAGRequest` | query (str 1-2000), user_id, user_clearance (int 1-4), include_sources (bool), temperature (float?) |
| `CitationSource` | chunk_id, filename, page (int?) |
| `RAGResponse` | query, answer, confidence (float 0-1), sources (List[CitationSource]), is_complete, processing_time_ms |
| `StreamingRAGResponse` | type (str), data (str), timestamp |
| `QueryAnalyticsRequest` | user_id, date_from?, date_to? |
| `QueryAnalyticsResponse` | total_queries, gap_queries, gap_percentage, avg_confidence, top_gaps (List[dict]), date_range (dict) |
| `HealthResponse` | status, database, qdrant, service |

#### `app/services/__init__.py` — EmbeddingService + VectorSearchService

```python
class EmbeddingService:
    def __init__(self, model_name: str = "sentence-transformers/all-MiniLM-L6-v2")
    @property model -> SentenceTransformer           # lazy-loaded
    @property embedding_dim -> int
    def embed(text: str) -> List[float]
    def embed_batch(texts: List[str]) -> List[List[float]]

class VectorSearchService:
    def __init__(self, qdrant_url: str, api_key: str, embedding_dim: int = 384)
    @property client -> QdrantClient                 # lazy-loaded
    def ensure_collection(collection_name: str = "documents") -> None
    def index_chunk(chunk_id, embedding, metadata) -> None
    def index_chunks(chunks: List[dict]) -> None
    def search(query_embedding, limit, min_score, clearance_level?) -> List[dict]
    def delete_by_document(document_id: str) -> None
```

#### `app/services/rag.py` — RAGService

```python
class RAGService:
    def __init__(self)
    # Uses google.generativeai (Gemini 2.5 Flash) lazily loaded
    def generate_with_context(query, context_chunks, temperature?) -> Tuple[str, float]
    def _build_context(context_chunks) -> str
    def _build_rag_prompt(query, context) -> str
    def _calculate_confidence(context_chunks) -> float
    def _generate_without_llm(query, context_chunks) -> Tuple[str, float]  # fallback
    def detect_gap(query, confidence, found_documents) -> Tuple[bool, str?]
```

#### `app/services/hybrid_search.py` — HybridSearchService

```python
class HybridSearchService:
    def __init__(self, bm25_weight: float = 0.3, dense_weight: float = 0.7)
    def build_bm25_index(documents: List[str]) -> None
    def _normalize_scores(scores) -> List[float]
    def hybrid_search(query, dense_results, bm25_weight?, dense_weight?) -> List[dict]
    # Uses rank_bm25.BM25Okapi and Reciprocal Rank Fusion (k=60)
```

#### `app/utils/__init__.py` — DocumentProcessor

```python
class DocumentProcessor:   # All static methods
    @staticmethod validate_file(file_path, max_size_mb) -> Tuple[bool, str]
    @staticmethod extract_text(file_path) -> Tuple[str, dict]   # Uses docling
    @staticmethod chunk_text(text, chunk_size, overlap) -> List[str]
    @staticmethod create_chunk_metadata(chunk_text, chunk_index, doc_id, filename, clearance_level) -> dict
```

#### `app/utils/auth.py`

```python
async def verify_jwt_token(request) -> dict       # FastAPI dependency, extracts user data
def verify_internal_token(auth_header) -> bool    # Validates INTERNAL_SERVICE_TOKEN
def create_jwt_token(user_data, expires_hours) -> str
```

#### `app/routers/` — API Endpoints

| Router | Prefix | Endpoints |
|---|---|---|
| `search` | `/api/rag/search` | `POST /` → hybrid search |
| `rag` | `/api/rag` | `POST /generate` → RAG answer; `POST /stream` → streaming RAG |
| `documents` | `/api/rag/documents` | `GET /` → list; `POST /upload` → upload+process; `GET /{doc_id}` → detail; `GET /{doc_id}/chunks` → chunks; `DELETE /{doc_id}` → delete |
| `analytics` | `/api/rag/analytics` | `GET /gaps` → knowledge gaps; `GET /summary` → query summary; `GET /search-performance` → metrics |

### 3.3 Admin Service (Python / SQLAlchemy / Pydantic / APScheduler)

#### `app/models/__init__.py` — SQLAlchemy Models

| Model | Table | Fields |
|---|---|---|
| `AuditLog` | audit_logs | id (String(36) PK), user_id, action (String), resource_type (String), resource_id (String?), changes (JSON?), reason (Text?), ip_address (String?), user_agent (String?), created_at |
| `GapAnalysis` | gap_analyses | id (String(36) PK), analysis_date, date_from, date_to, total_queries (Int), gap_queries (Int), gap_percentage (Float), top_gaps (JSON?), by_clearance (JSON?), created_at |
| `AnalyticsSnapshot` | analytics_snapshots | id (String(36) PK), period (String), period_start, period_end, total_users (Int), active_users (Int), total_queries (Int), total_documents (Int), avg_query_confidence (Float?), avg_response_time_ms (Float?), search_success_rate (Float?), metrics_by_clearance (JSON?), top_queries (JSON?), created_at |
| `SystemHealth` | system_health | id (String(36) PK), auth_service_healthy (Bool), rag_service_healthy (Bool), social_service_healthy (Bool), database_healthy (Bool), database_connections (Int?), cache_hit_rate (Float?), error_rate (Float?), cpu_usage_percent (Float?), memory_usage_percent (Float?), disk_usage_percent (Float?), checked_at |

**Enum:**
```python
class AuditAction(str, enum.Enum):
    CREATE, READ, UPDATE, DELETE, LOGIN, LOGOUT, PERMISSION_CHANGE,
    GAP_DETECTION, DOCUMENT_UPLOAD
```

#### `app/schemas/__init__.py` — Pydantic Schemas

| Schema | Key Fields |
|---|---|
| `AuditLogRequest` | action, resource_type, resource_id?, changes?, reason? |
| `AuditLogResponse` | id, user_id, action, resource_type, created_at |
| `GapAnalysisResponse` | id, analysis_date, total_queries, gap_queries, gap_percentage, top_gaps?, created_at |
| `AnalyticsMetrics` | total_users, active_users, total_queries, total_documents, avg_query_confidence?, search_success_rate?, avg_response_time_ms? |
| `AnalyticsSnapshotResponse` | id, period, period_start, period_end, metrics (AnalyticsMetrics), created_at |
| `ServiceStatus` | name, healthy, last_checked |
| `SystemHealthResponse` | services (List[ServiceStatus]), database_healthy, error_rate?, cache_hit_rate?, timestamp |
| `DashboardOverview` | total_users, active_today, documents_indexed, queries_today, gap_percentage, system_healthy, last_updated |
| `UserActivityReport` | user_id, queries_count, documents_uploaded, last_activity, clearance_level, active |

**Aliases:** `AuditLogSchema = AuditLogResponse`, `CreateAuditLogSchema = AuditLogRequest`, `GapAnalysisSchema = GapAnalysisResponse`, etc.

#### `app/services/` — Services

```python
class GapAnalysisService:
    def __init__(self, db: Session)
    async def fetch_and_store_gaps(self) -> int          # HTTP → RAG /analytics/gaps
    def get_critical_gaps(self) -> List[GapAnalysis]
    def get_gap_statistics(self) -> dict
    def resolve_gap(self, gap_id, resolution_details) -> bool

class HealthMonitorService:
    def __init__(self, db: Session)
    async def check_service_health(self, service_url, timeout) -> Dict
    async def check_all_services(self) -> Dict[str, Dict]
    def get_system_health(self) -> SystemHealth          # Uses psutil
    def get_health_history(self, hours) -> List[SystemHealth]
    def get_health_alerts(self) -> List[Dict]
    def calculate_health_score(self) -> float             # 0-100

class SchedulerService:
    def __init__(self)
    def add_job(self, func, trigger, trigger_args, job_id, **kwargs)
    def remove_job(self, job_id)
    def get_jobs(self) -> list
    def start(self)
    def stop(self)
```

**Module-level:**
```python
scheduler = BackgroundScheduler()  # singleton
def get_scheduler() -> SchedulerService
def setup_default_jobs()           # Registers nightly jobs
```

#### `app/routers/` — API Endpoints

| Router | Prefix | Endpoints |
|---|---|---|
| `audit` | `/audit` | `POST /logs` → create; `GET /logs` → list (filtered); `GET /logs/:log_id` → detail; `DELETE /logs` → cleanup; `GET /stats` → statistics |
| `analytics` | `/analytics` | `GET /gaps` → list gaps; `GET /gaps/:gap_id` → gap detail; `POST /gaps/sync` → sync from RAG; `GET /snapshots` → list; `GET /snapshots/latest` → latest; `POST /snapshots/capture` → capture; `GET /summary` → period summary |
| `health` | `/health` | `GET /` → service health; `GET /services` → check all; `GET /system` → system metrics; `GET /history` → health history; `POST /alerts` → threshold alerts |
| `dashboard` | `/dashboard` | `GET /overview` → dashboard overview; `GET /audit-summary` → audit summary; `GET /gap-analysis` → gap dashboard; `GET /performance` → performance metrics |

### 3.4 Social Service (NestJS / Prisma)

#### `prisma/schema.prisma` — Database Schema

**Models:**

| Model | Table | Fields | Relations |
|---|---|---|---|
| `Channel` | channels | id (UUID PK), name, description?, is_private (Bool), clearance_required (Int 1-4), created_by_user_id, createdAt | has many ChannelMember, has many Message, has many GapNotification |
| `ChannelMember` | channel_members | channelId + userId (composite PK), joinedAt | belongs to Channel |
| `Conversation` | conversations | id (UUID PK), createdAt | has many UserConversation, has many Message |
| `UserConversation` | user_conversations | userId + conversationId (composite PK) | belongs to Conversation |
| `Message` | messages | id (UUID PK), conversationId? (FK), channelId? (FK), senderId, type (MessageType enum), content, citation_data (JSON?), sent_at | belongs to Channel?, belongs to Conversation? |
| `GapNotification` | gap_notifications | id (UUID PK), channelId (FK), gap_id, theme, sent_at | belongs to Channel |

**Enum:**
```prisma
enum MessageType {
  TEXT
  CITATION
  GAP_NOTIFICATION
  SYSTEM
}
```

#### `src/chat/chat.service.ts` — ChatService

```typescript
@Injectable()
class ChatService {
  constructor(private prisma: PrismaService)

  // Direct Messages
  async createConversation(participantIds: string[])                          → Conversation
  async getUserConversations(userId: string)                                  → Conversation[]
  async sendDirectMessage(senderId, conversationId, content, citation_data?)  → Message
  async getDirectMessages(conversationId, userId, limit)                      → Message[]

  // Channels
  async createChannel(userId, name, description?, is_private?, clearance_required?) → Channel
  async listChannels(userId, clearance_level)                                 → Channel[]
  async joinChannel(userId, channelId, clearance_level)                       → ChannelMember
  async sendChannelMessage(userId, channelId, content, type, citation_data?) → Message
  async getChannelMessages(channelId, userId, limit)                          → Message[]

  // Backward compatibility
  async sendMessage(senderId, conversationId, content)    → Message
  async getMessages(conversationId, userId, limit)         → Message[]
}
```

#### `src/chat/chat.gateway.ts` — ChatGateway (WebSocket)

```typescript
@WebSocketGateway({ cors: { origin: '*' }, namespace: '/chat' })
class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  // Private state
  private userSockets: Map<string, Set<string>>    // userId → Set<socketId>

  async handleConnection(client: AuthenticatedSocket)     // JWT verify, emit user_online
  handleDisconnect(client: AuthenticatedSocket)           // emit user_offline if last socket

  @SubscribeMessage('join_conversation')   → joins Socket.IO room `conversation:{id}`
  @SubscribeMessage('join_channel')        → validates clearance, joins room `channel:{id}`
  @SubscribeMessage('leave_channel')       → leaves room
  @SubscribeMessage('list_channels')       → returns channels list
  @SubscribeMessage('send_message')        → routes to DM or channel, emits new_message
  @SubscribeMessage('typing')              → broadcasts typing indicator

  getOnlineUsers(): string[]
  async emitGapNotificationToChannel(channelId, gapNotification): void
}
```

**Events emitted by gateway:**
- `user_online` — broadcast when user connects
- `user_offline` — broadcast when user disconnects
- `new_message` — sent to conversation/channel room
- `user_typing` — typing indicator to room
- `user_joined_channel` — notification to channel room
- `user_left_channel` — notification to channel room
- `gap_notification` — gap alert to channel room

#### `src/chat/chat.controller.ts` — ChatController (REST)

```typescript
@Controller('chat')
@UseGuards(AuthGuard)
class ChatController {
  constructor(chatService: ChatService, chatGateway: ChatGateway)

  // Presence
  @Get('online')                          → { online: string[] }

  // Direct Messages
  @Get('conversations')                   → Conversation[]
  @Post('conversations')                  → Conversation (or existing)
  @Get(':conversationId/messages')        → Message[]

  // Channels
  @Post('channels')                       → Channel
  @Get('channels')                        → Channel[]
  @Get('channels/:channelId')             → { channelId, message }
  @Post('channels/:channelId/join')       → { success, message }
  @Post('channels/:channelId/leave')      → { success, message }
  @Get('channels/:channelId/messages')    → Message[]
  @Post('channels/:channelId/messages')   → { success, message }
}
```

#### `src/chat/chat-internal.controller.ts` — ChatInternalController

```typescript
@Controller('internal/chat')
class ChatInternalController {
  constructor(chatService, chatGateway, prismaService, configService)

  private verifyInternalAuth(authHeader)     // Validates INTERNAL_SERVICE_TOKEN

  @Post('gap-notify')                       → stores GapNotification, emits via WS
  @Post('health')                           → { status: 'ok' }
}
```

#### DTOs

| DTO | Fields | Validators |
|---|---|---|
| `CreateChannelDto` | name (string), description? (string), is_private? (boolean), clearance_required? (int 1-4) | @IsNotEmpty, @IsString, @IsOptional, @IsBoolean, @IsInt, @Min, @Max |
| `CreateConversationDto` | participantIds (string[]) | @IsArray, @IsUUID('4', { each: true }) |
| `SendMessageDto` | content, conversationId?, channelId?, type?, citation_data? (CitationDataDto) | @IsNotEmpty, @IsOptional, @IsUUID, @IsEnum, @ValidateNested |
| `SendChannelMessageDto` | content, type? ('TEXT' \| 'CITATION' \| 'GAP_NOTIFICATION' \| 'SYSTEM'), citation_data? | @IsNotEmpty, @IsOptional, @IsIn, @IsObject |
| `CitationDataDto` | query, answer, confidence (0-1), sources (CitationSourceDto[]) | @IsNotEmpty, @IsNumber, @Min, @Max, @IsArray, @ValidateNested |
| `CitationSourceDto` | chunk_id, filename, page? | @IsNotEmpty, @IsString, @IsNumber |

#### `src/auth/auth.guard.ts` — AuthGuard

```typescript
@Injectable()
class AuthGuard implements CanActivate {
  constructor(jwtService: JwtService, configService: ConfigService)
  async canActivate(context: ExecutionContext): Promise<boolean>
  private extractTokenFromHeader(request) → string | undefined
}
```

#### `src/auth/auth.decorator.ts` — @CurrentUser

```typescript
export const CurrentUser = createParamDecorator(
  (data: string, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return data ? request.user?.[data] : request.user;
  }
)
```

#### `src/prisma/prisma.service.ts` — PrismaService

```typescript
@Injectable()
class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit(): Promise<void>    // await this.$connect()
  async onModuleDestroy(): Promise<void> // await this.$disconnect()
}
```

### 3.5 Frontend (React / MUI / Zustand / React Router)

#### `src/store/authStore.ts` — useAuthStore (Zustand)

```typescript
interface AuthUser {
  id: string; email: string; username: string;
  role: 'USER' | 'MANAGER' | 'ADMIN';
  clearance_level: 1 | 2 | 3 | 4;
  totp_enabled: boolean; avatar?: string; avatar_url?: string | null;
  employee_profile?: { employee_id, first_name, last_name, display_name?, job_title?, department?, team?, phone?, office_location?, manager_id?, hired_at? } | null;
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  twoFAToken: string | null;
  isAuthenticated: boolean;
  pendingTwoFA: boolean;

  login(email, password): Promise<void>
  signup(email, username, password): Promise<void>
  logout(): void
  verifyTOTP(code): Promise<void>
  setupTOTP(): Promise<{ secret, qrCode, backupCodes }>
  confirmTOTP(totpCode, secret): Promise<{ message, backupCodes }>
  loadAuthFromStorage(): void
  setAuthTokens(accessToken, refreshToken, user): void
}
```

#### `src/api/client.ts` — Axios Instance

```typescript
// Base URL: /api (proxied by Nginx)
// Request interceptor: attaches Bearer token from localStorage
// Response interceptor: on 401, attempts token refresh via POST /auth/refresh
//   → on success: retries original request
//   → on failure: clears storage, redirects to /login
```

#### `src/App.tsx` — Router & Theme

**Route Table:**

| Path | Component | Auth Required | Role Gate |
|---|---|---|---|
| `/login` | LoginPage | No (redirects if authenticated) | — |
| `/signup` | SignupPage | No | — |
| `/logout` | LogoutPage | No | — |
| `/dashboard` | Dashboard | Yes | — |
| `/profile` | ProfilePage | Yes | — |
| `/profile/:userId` | UserProfilePage | Yes | — |
| `/directory` | EmployeeDirectory | Yes | — |
| `/chat` | ChatPage | Yes | — |
| `/channels` | ChannelsManager | Yes | — |
| `/rag` | RAGChat | Yes | — |
| `/documents` | DocumentUpload | Yes | — |
| `/manage-documents` | DocumentManager | Yes | — |
| `/totp-setup` | TOTPSetup | Yes | — |
| `/query-history` | QueryHistory | Yes | — |
| `/gaps` | GapAnalysis | Yes | ADMIN, MANAGER |
| `/admin` | AdminDashboard | Yes | ADMIN, MANAGER |
| `/audit-logs` | AuditLogs | Yes | ADMIN, MANAGER |
| `/feedback` | FeedbackViewer | Yes | ADMIN, MANAGER |
| `/users` | UserManagement | Yes | ADMIN |

#### `src/components/ProtectedRoute.tsx`

```typescript
interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: string[];     // e.g., ['ADMIN', 'MANAGER']
}
// Behavior: if !isAuthenticated → redirect to /login
//           if requiredRole && !role matches → redirect to /dashboard
```

#### `src/components/Sidebar.tsx`

```
Navigation items (always visible):
  - Dashboard, RAG Chat, Query History, Chat, Channels, Directory, Documents, Upload

Navigation items (ADMIN/MANAGER only):
  - Admin Dashboard, Audit Logs, Gap Analysis, Feedback

Navigation items (ADMIN only):
  - User Management

Also: Logout button (with confirmation dialog)
```

#### `src/components/sics/` — Design System Components

| Component | Description |
|---|---|
| `SicsPageContainer` | Page layout wrapper with padding |
| `SicsSectionHeader` | Section header with title, subtitle, icon, and action slot |
| `SicsCard` | Card container |
| `SicsStatCard` | Metric display card |
| `SicsStatusChip` | Status badge (variants: success, warning, error, info) |
| `SicsPrimaryButton` / `SicsSecondaryButton` | Styled MUI buttons |
| `SicsDataTable` | Generic sortable data table |
| `SicsEmptyState` | Empty state placeholder with icon, title, description, action |
| `SicsLoadingState` | Loading spinner |

#### `src/theme/` — Theme System

| File | Contents |
|---|---|
| `tokens.ts` | Design tokens: colors (semantic, role, clearance, status), typography (sizes, weights), spacing, radii, shadows, zIndex, transitions |
| `colors.ts` | Color maps: `ROLE_COLORS`, `ROLE_BG`, `CLEARANCE_COLORS`, `CLEARANCE_BG`, `CLEARANCE_LABELS`, `CLEARANCE_SHORT`, `STATUS_COLORS`, `HEALTH_COLORS`, `DOCUMENT_STATUS`, `SEVERITY_COLORS`, `AUDIT_STATUS_COLORS`, `ACCENT_COLORS`. Getter functions: `getRoleColor()`, `getRoleBg()`, `getClearanceColor()`, `getClearanceBg()`, `getClearanceLabel()`, `getStatusColor()`, `getHealthColor()` |
| `theme.ts` | `buildSicsTheme(mode, primaryColor)` → MUI Theme with component overrides for Button, Card, Paper, Chip, TextField, TableCell, Tabs, Tab, Dialog, Alert. `THEME_PRESETS` array (Indigo, Blue, Emerald, Rose) |
| `index.ts` | Barrel exports |

---

## 4. Step-by-Step Execution Flows

### 4.1 User Registration

```
1. Browser → POST /api/auth/register { username, email, password }
2. Nginx → proxy to auth-service:3001
3. express-rate-limit (registerLimiter): 3/hour per IP (skipped in dev)
4. validate(registerSchema) middleware (Joi)
5. AuthController.register()
   a. Check ALLOW_PUBLIC_REGISTRATION env var → 403 if false
   b. Call AuthService.register({ username, email, password })
      i.   Normalize email to lowercase
      ii.  Check if email matches FIRST_ADMIN_EMAIL → role=ADMIN
      iii. Determine clearance_level from role (ADMIN=4, MANAGER=3, USER=1)
      iv.  Check unique email → throw if exists
      v.   Check unique username → throw if exists
      vi.  Hash password with bcryptjs (10 rounds)
      vii. Prisma User.create() with employee_profile if provided
      viii. Create EmailVerification record (random token, 24h expiry)
      ix.  Sign access JWT (purpose='access', 7d)
      x.   Sign refresh JWT (with random jti, 7d)
      xi.  Store refresh token hash in RefreshToken table
      xii. Return { user, token, refreshToken }
   c. Set refreshToken in HTTP-only cookie (7d, secure, strict)
   d. Return 201 { success, data: { user, token }, message }
```

### 4.2 User Login (No 2FA)

```
1. Browser → POST /api/auth/login { email, password }
2. Nginx → auth-service:3001
3. loginLimiter: 5 attempts/15min per IP (skipped in dev)
4. validate(loginSchema) middleware
5. AuthController.login()
   a. AuthService.authenticate(email, password)
      i.   Find user by email OR username (case-insensitive)
      ii.  Compare password with bcryptjs
      iii. Check is_active → throw if deactivated
      iv.  Check email_verified if EMAIL_VERIFICATION_REQUIRED → throw if unverified
      v.   If user.is_2fa_enabled:
           - Sign short-lived JWT with purpose='2fa_verification' (5min expiry)
           - Return { user, token: twoFAToken, requires2FA: true }
      vi.  Set user status=ONLINE
      vii. Sign access + refresh tokens
      viii. Store refresh token hash
      ix.  Return { user, token, refreshToken }
   b. If requires2FA: return 200 with { data: { user, token, requires2FA: true } }
   c. Set refreshToken cookie
   d. Return 200 { success, data: { user, token }, message: "Login successful" }
```

### 4.3 Login with 2FA

```
1. [Same as 4.2 steps 1-5a.v] → returns requires2FA: true
2. Frontend authStore.login() → sets pendingTwoFA=true, twoFAToken stored
3. Frontend renders TOTP input (TOTPSetup or inline)
4. Browser → POST /api/auth/verify-2fa { code }
   - Authorization header: Bearer {twoFAToken} (purpose='2fa_verification')
5. authenticate2FAToken middleware verifies token purpose
6. AuthController.verify2FA()
   a. AuthService.verify2FA(userId, code)
      i.   Find user, verify is_2fa_enabled + totp_secret exists
      ii.  speakeasy.totp.verify({ secret, encoding: 'base32', token: code, window: 2 })
      iii. Set user status=ONLINE
      iv.  Sign access + refresh tokens
      v.   Store refresh token
      vi.  Return { user, token, refreshToken }
   b. Set refreshToken cookie
   c. Return 200 with full auth data
7. Frontend: sets isAuthenticated=true, stores tokens
```

### 4.4 Token Refresh

```
1. Axios interceptor catches 401 on any API call
2. Browser → POST /api/auth/refresh (cookies include refreshToken)
3. AuthController.refreshToken()
   a. Extract refreshToken from req.cookies.refreshToken
   b. AuthService.refreshAccessToken(refreshToken)
      i.   jwt.verify(refreshToken) → decode userId + jti
      ii.  Hash token, find in RefreshToken table
      iii. Check not revoked + not expired
      iv.  Find user
      v.   Sign new access token + new refresh token
      vi.  Mark old refresh token as revoked
      vii. Store new refresh token hash
      viii. Return { token, refreshToken, userId }
   c. Set new refreshToken cookie
   d. Fetch fresh user data from DB
   e. Return 200 { data: { token, user } }
4. Axios interceptor: stores new token, retries original request
```

### 4.5 Document Upload & Processing

```
1. Frontend: user selects file(s) + clearance level
2. Browser → POST /api/rag/documents/upload (multipart/form-data)
   - File field: "file"
   - Form field: "clearance_level"
   - Header: Authorization: Bearer {token}
3. Nginx → rag-service:8001
4. verify_jwt_token dependency extracts user data
5. documents.upload_document()
   a. Save file to /tmp/rag-uploads/{uuid}_{filename}
   b. DocumentProcessor.validate_file() → check size + type
   c. Create Document record in DB (status='processing')
   d. asyncio.create_task(_process_document_async(...))
   e. Return DocumentResponse (status='processing', chunk_count=0)
6. Background task _process_document_async():
   a. Phase 1 — Extracting:
      - Set processing_phase='extracting'
      - asyncio.to_thread(DocumentProcessor.extract_text) → uses docling
   b. Phase 2 — Chunking:
      - Set processing_phase='chunking'
      - asyncio.to_thread(DocumentProcessor.chunk_text) → 512 char chunks, 128 overlap
   c. Phase 3 — Embedding + Indexing (in batches of EMBEDDING_BATCH_SIZE):
      - Set processing_phase='embedding'
      - For each batch:
        i.   asyncio.to_thread(embedding_service.embed_batch) → sentence-transformers model
        ii.  Build DocumentChunk records + Qdrant points
        iii. Bulk insert chunks to PostgreSQL
        iv.  vector_search.index_chunks() → Qdrant HTTP upsert
        v.   Update progress_current
   d. Set status='completed'
   e. On error: set status='failed', error_message
   f. Cleanup temp file

7. Frontend polls GET /api/rag/documents/ every 2s while any doc is processing
```

### 4.6 RAG Query Generation

```
1. Browser → POST /api/rag/generate { query, user_id, user_clearance, include_sources, temperature? }
2. verify_jwt_token dependency
3. rag.generate_with_rag()
   a. Verify user_clearance matches token clearance_level
   b. embedding_service.embed(query) → query vector (384-dim)
   c. vector_search.search(query_embedding, limit=5, min_score=0.35)
      → Qdrant cosine similarity search
   d. Filter results by clearance_level ≤ user_clearance
   e. found_documents = len(allowed_results) > 0
   f. rag_service.generate_with_context(query, context_chunks, temperature)
      i.   _build_context() → concatenate chunk content
      ii.  _build_rag_prompt() → format prompt with context
      iii. google.generativeai (Gemini 2.5 Flash) → generate text
      iv.  _calculate_confidence() → based on context relevance
   g. rag_service.detect_gap(query, confidence, found_documents)
      → is_gap = (confidence < 0.3) or (!found_documents)
   h. Store UserQuery record in DB
   i. Build CitationSource list from allowed_results
   j. Return RAGResponse { query, answer, confidence, sources, is_complete, processing_time_ms }
```

### 4.7 RAG Streaming

```
1. Browser → POST /api/rag/stream { query, user_id, user_clearance, ... }
2. rag.stream_rag_generation()
   a. Generate embedding + vector search (same as 4.6 steps b-d)
   b. Return StreamingResponse with async generator:
      i.   Yield sources JSON line (if include_sources)
      ii.  Generate full answer via RAGService
      iii. Yield content in 20-char chunks as JSON lines
      iv.  Yield completion event with confidence + timing
      v.   Store UserQuery record
3. Frontend parses NDJSON stream, renders progressively
```

### 4.8 WebSocket Chat Connection & Messaging

```
1. Frontend: io('wss://localhost:8443/api/social', { auth: { token } })
2. ChatGateway.handleConnection(client):
   a. Extract token from handshake.auth.token or Authorization header
   b. jwtService.verifyAsync(token) → decode payload
   c. Store client.data = { userId, clearance_level }
   d. Add socket.id to userSockets Map
   e. If first socket for user: emit 'user_online' to all

3. User sends message (WS event 'send_message'):
   a. ChatGateway.handleMessage(payload, client):
      i.   Parse payload { channelId | conversationId, content, type?, citation_data? }
      ii.  If channelId → chatService.sendChannelMessage()
           - Verify user is channel member
           - Create Message record in DB
           - Emit 'new_message' to channel room
      iii. If conversationId → chatService.sendDirectMessage()
           - Verify user is conversation participant
           - Create Message record in DB
           - Emit 'new_message' to conversation room

4. Join channel (WS event 'join_channel'):
   a. chatService.joinChannel() → validates clearance, creates ChannelMember
   b. client.join(`channel:{channelId}`)
   c. Emit 'user_joined_channel' to room

5. Disconnect:
   a. Remove socket from userSockets
   b. If no sockets left for user: emit 'user_offline'
```

### 4.9 Gap Notification Flow (Cross-Service)

```
1. Admin scheduler detects gap (nightly job)
2. admin-service → POST /api/social/internal/chat/gap-notify
   - Header: Authorization: Bearer {INTERNAL_SERVICE_TOKEN}
   - Body: { gap_id, theme, channelId }
3. ChatInternalController.emitGapNotification():
   a. verifyInternalAuth(authHeader)
   b. Create GapNotification record in social-db
   c. chatGateway.emitGapNotificationToChannel(channelId, gapNotification)
      → server.to(`channel:${channelId}`).emit('gap_notification', { type, gapId, theme, ... })
4. All connected clients in that channel room receive the 'gap_notification' event
```

### 4.10 Admin Dashboard Data Flow

```
1. Frontend GET /api/admin/dashboard/overview
2. admin-service dashboard.get_dashboard_overview():
   a. Query today's audit log count
   b. Query today's gap analysis count
   c. Get 5 most recent logs + gaps
   d. Get latest AnalyticsSnapshot + SystemHealth
   e. Return aggregated overview JSON

3. Frontend GET /api/admin/health/services
4. admin-service health.check_all_services():
   a. HTTP GET auth-service:3001/health → status
   b. HTTP GET rag-service:8001/health → status
   c. HTTP GET social-service:3002/health → status
   d. Return combined health status
```

### 4.11 Error Handling Pathways

```
Auth Service:
  - AppError (custom) → caught by errorHandler middleware → returns { success: false, message }
  - Prisma errors → caught → 400 with message
  - JWT errors → authenticateToken middleware → 401/403
  - Multer errors → upload middleware → 400

RAG Service:
  - FastAPI HTTPException → automatic JSON response
  - Global exception_handler → catches all unhandled → 500 "Internal server error"
  - Document processing errors → document.status='failed', error_message stored
  - Qdrant connection errors → logged, fallback to empty results

Admin Service:
  - httpx.RequestError → 503 "Service unavailable"
  - SQLAlchemy errors → db.rollback() → 500
  - Global exception_handler → catches all unhandled → 500

Social Service:
  - NestJS exception filters → automatic JSON response
  - Guards → UnauthorizedException (401) / ForbiddenException (403)
  - WebSocket errors → client.disconnect() on auth failure
```

### 4.12 Password Reset Flow

```
1. POST /api/auth/request-password-reset { email }
2. AuthService.requestPasswordReset():
   a. Find user by email (or return generic message)
   b. Generate random 32-byte hex token
   c. Store in EmailVerification with 1-hour expiry
   d. Return { message, resetToken } (message always same to prevent enumeration)
3. Frontend displays reset link (with token)

4. POST /api/auth/reset-password { token, newPassword }
5. AuthService.resetPassword():
   a. Find EmailVerification by token
   b. Check not expired
   c. Hash new password
   d. Update user.password_hash
   e. Revoke ALL user's refresh tokens
   f. Delete the verification record
   g. Return { message: "Password reset successfully" }
```

### 4.13 Avatar Upload Flow

```
1. POST /api/auth/avatar (multipart, field: "avatar")
2. upload middleware: Multer memoryStorage, 5MB limit, image-only filter
3. AuthController.uploadAvatar():
   a. Save file to public/avatars/{originalName} (via multer)
   b. Construct avatarUrl = /avatars/{filename}
   c. authService.updateAvatar(userId, avatarUrl)
      → Prisma user.update({ avatar_url: normalized })
   d. Return { avatarUrl, avatar_url, user }
4. Static file serving: express.static('/avatars')
5. Nginx proxies /avatars/ → auth-service
```

---

## Appendix: Infrastructure & Deployment

### Docker Compose Services

| Service | Image / Build | Port | Depends On |
|---|---|---|---|
| auth-db | postgres:16-alpine | 5433 | — |
| rag-db | postgres:16-alpine | 5434 | — |
| admin-db | postgres:16-alpine | 5435 | — |
| social-db | postgres:16-alpine | 5436 | — |
| qdrant | qdrant/qdrant:v1.7.1 | 6333, 6334 | — |
| auth-service | node:22-bookworm | 3001 | auth-db |
| rag-service | python:3.11-slim | 8001 | rag-db, qdrant |
| admin-service | python:3.11-slim | 8002 | admin-db |
| social-service | node:22-alpine | 3002 | social-db |
| frontend | node:22-alpine | 5173 | all backend services |
| nginx | nginx:stable-alpine | 80, 443 | all services |
| prometheus | prom/prometheus:v2.54.1 | 9090 | — (monitoring stack) |
| loki | grafana/loki:3.1.0 | 3100 | — |
| promtail | grafana/promtail:3.1.0 | 9080 | loki |
| grafana | grafana/grafana:11.1.4 | 3000 | prometheus, loki |

### Network

All services communicate on `sics-network` (bridge driver). Only nginx exposes ports 80/443 externally. Grafana exposes 3000 when monitoring stack is active.

### Volumes

`auth_db_data`, `rag_db_data`, `admin_db_data`, `social_db_data`, `qdrant_data`, `auth_service_node_modules`, `social_service_node_modules`, `auth_service_avatars`, `prometheus_data`, `loki_data`, `grafana_data`, `promtail_positions`

### Makefile Commands

| Command | Description |
|---|---|
| `make up` | Build + start core services |
| `make dev` | Start existing containers |
| `make monitoring` | Add Prometheus/Loki/Grafana |
| `make down` | Stop + remove all containers |
| `make rebuild` | Clean rebuild from scratch |
| `make migrate` | Run all DB migrations |
| `make test` | Run all test suites |
| `make health` | Check service health |
| `make ingest FILE=path LEVEL=n` | Upload document via CLI |
| `make clean` | Remove stack + volumes |
| `make quick-start` | Full stack startup + health check |
