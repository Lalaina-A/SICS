# SICS Full Docker Stack - Quick Start

## Prerequisites

- Docker Engine v20.10+
- Docker Compose v2.0+
- ~20GB free disk space (for images, containers, and volumes)

## Quick Start (3 commands)

```bash
# 1. Clone and enter directory
cd /home/bart/EntryPoint/SICS

# 2. Build and start all services
docker compose up -d --build

# 3. Wait ~60 seconds for all services to be healthy, then test
docker compose ps
```

## Verify All Services Are Running

```bash
# Check status (should show all "healthy" or "running")
docker compose ps

# Expected output:
# NAME                           STATUS
# sics-auth-service              healthy
# sics-rag-service               healthy
# sics-admin-service             healthy
# sics-social-service            healthy
# sics-frontend                  running
# sics-nginx-gateway             running
# sics-auth-db                   healthy
# sics-rag-db                    healthy
# sics-admin-db                  healthy
# sics-social-db                 healthy
# sics-qdrant                    healthy
```

## Access Points

| Service | URL | Purpose |
|---------|-----|---------|
| **Frontend** | http://localhost:8080 | Main SPA application |
| **Nginx Gateway** | http://localhost:8080 | API gateway (combined) |
| **RAG Service Docs** | http://localhost:8001/docs | RAG API documentation |
| **Admin Service Docs** | http://localhost:8002/docs | Admin API documentation |
| **Qdrant Dashboard** | http://localhost:6334 | Vector database UI |
| **Grafana** | http://localhost:3000 | Monitoring dashboards |
| **Prometheus** | http://localhost:9090 | Metrics storage |

## Test Workflow

### 1. Create a User Account

```bash
curl -X POST http://localhost:8080/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@sics.local",
    "username": "testuser",
    "password": "TestPassword123!"
  }'
```

Expected response:
```json
{
  "user": {
    "id": 1,
    "email": "test@sics.local",
    "username": "testuser",
    "role": "USER",
    "clearance_level": 1,
    "totp_enabled": false
  },
  "access_token": "eyJ0eXAiOiJKV1QiLC...",
  "refresh_token": "eyJ0eXAiOiJKV1QiLC..."
}
```

### 2. Save the Token

```bash
export TOKEN="your_access_token_from_above"
export BASE_URL="http://localhost:8080"
```

### 3. Test RAG Service - Upload a Document

```bash
# Create a test document
echo "SICS is a Knowledge Governance Engine for secure RAG operations." > test_doc.txt

# Upload it
curl -X POST $BASE_URL/api/rag/documents/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@test_doc.txt" \
  -F "clearance_level=1"
```

### 4. Test RAG Service - Query

```bash
curl -X POST $BASE_URL/api/rag/generate \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "What is SICS?",
    "stream": false
  }'
```

Expected response:
```json
{
  "answer": "SICS is a Knowledge Governance Engine for secure RAG operations.",
  "confidence": 0.92,
  "sources": [...]
}
```

### 5. Test Admin Service - View System Health

```bash
curl $BASE_URL/api/admin/health \
  -H "Authorization: Bearer $TOKEN"
```

### 6. Test Social Service - List Channels

```bash
curl $BASE_URL/api/social/channels \
  -H "Authorization: Bearer $TOKEN"
```

### 7. Visit Frontend in Browser

Open http://localhost:8080 in your browser and:
1. Login with `test@sics.local` / `TestPassword123!`
2. Navigate to "RAG Chat" and ask a question
3. Try uploading a document in "Documents"
4. Check "Gap Analysis" for detected knowledge gaps
5. Go to "Admin" dashboard to see audit logs and service health

## Monitoring

### View Logs

```bash
# All services
docker compose logs -f

# Specific service
docker compose logs -f auth-service
docker compose logs -f rag-service
docker compose logs -f social-service
docker compose logs -f admin-service

# Follow last 50 lines
docker compose logs --tail 50
```

### Access Grafana Dashboards

1. Go to http://localhost:3000
2. Login with `admin` / `admin`
3. Click "Dashboards" → "SICS Overview"
4. View real-time metrics from Prometheus and Loki

### Check Database

```bash
# Access auth service database
docker compose exec auth-db psql -U sics_auth -d sics_auth -c "SELECT * FROM users;"

# Access RAG service database
docker compose exec rag-db psql -U sics_rag -d sics_rag -c "SELECT * FROM documents;"
```

### Query Qdrant Vector Database

```bash
# Via web UI: http://localhost:6334/dashboard

# Or via API
curl http://localhost:6333/health
```

## Troubleshooting

### Services Won't Start

```bash
# Check what went wrong
docker compose logs auth-service
docker compose logs rag-service

# Rebuild everything from scratch
docker compose down -v --remove-orphans
docker compose up -d --build
```

### Database Connection Errors

```bash
# Check if databases are healthy
docker compose ps | grep db

# Force recreate databases
docker compose down -v
docker compose up -d postgres  # Wait for readiness
docker compose up -d --build
```

### Frontend Not Loading

```bash
# Check if frontend built successfully
docker compose logs frontend

# Rebuild frontend
docker compose build --no-cache frontend
docker compose up -d frontend
```

### Nginx 502 Bad Gateway

Wait 30-60 seconds for all backend services to be healthy. Check:

```bash
docker compose ps
# All services should show "healthy" status
```

### Out of Memory

Docker volume size grew too large. Free up space:

```bash
# Remove unused images and volumes
docker system prune -a --volumes

# Check disk usage
docker system df
```

## Full Testing Sequence

```bash
#!/bin/bash
BASE_URL="http://localhost:8080"

echo "🚀 Testing SICS Stack..."

# 1. Health check
echo "1️⃣  Health check..."
curl -s $BASE_URL/api/auth/health | jq .

# 2. Create user
echo "2️⃣  Creating user..."
USER_RESPONSE=$(curl -s -X POST $BASE_URL/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "e2e@test.local",
    "username": "e2euser",
    "password": "E2ETest123!"
  }')
TOKEN=$(echo $USER_RESPONSE | jq -r '.access_token')
echo "Token: $TOKEN"

# 3. Upload document
echo "3️⃣  Uploading document..."
echo "SICS enables secure collaborative intelligence." > doc.txt
curl -s -X POST $BASE_URL/api/rag/documents/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@doc.txt" -F "clearance_level=1" | jq .

# 4. Query RAG
echo "4️⃣  Querying RAG..."
curl -s -X POST $BASE_URL/api/rag/generate \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"query": "What is SICS?"}' | jq .

# 5. Check admin dash
echo "5️⃣  Admin dashboard..."
curl -s $BASE_URL/api/admin/health -H "Authorization: Bearer $TOKEN" | jq .

echo "✅ Stack tests complete!"
```

## Cleanup

```bash
# Stop all services (keep volumes)
docker compose stop

# Stop and remove containers
docker compose down

# Complete cleanup (removes all volumes and images)
docker compose down -v --remove-orphans
docker system prune -a --volumes
```

## Environment Variables

All services read from `.env` file in the project root. Key variables:

```env
JWT_SECRET=your-jwt-secret          # Shared across all services
GEMINI_API_KEY=your-gemini-key      # Required for RAG
QDRANT_API_KEY=your-qdrant-api-key  # Vector database key
*_DB_PASSWORD=passwords             # Database credentials
```

## Performance Considerations

- **First startup**: 2-5 minutes (building images, initializing databases)
- **Subsequent startups**: 30-60 seconds
- **Database migrations**: Run automatically on container start
- **Vector embeddings**: Lazy-loaded on first query

## Next Steps

- [ ] Configure `.env` with your `GEMINI_API_KEY`
- [ ] Run `docker compose up -d --build`
- [ ] Wait for health checks (30-60 seconds)
- [ ] Visit http://localhost:8080
- [ ] Create test account and explore features
- [ ] Check Grafana at http://localhost:3000
- [ ] Review logs with `docker compose logs -f`

## Documentation

- [Backend Architecture](./docs/architecture.md)
- [Frontend Setup](./frontend/README.md)
- [RAG Service Guide](./backend/rag_service/README.md)
- [API Reference](./backend/admin_service/README.md)

---

**Questions?** Check service logs or open an issue.
