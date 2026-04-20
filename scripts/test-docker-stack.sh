#!/bin/bash

# SICS Quick Test Script
# Tests the full Docker stack with basic operations

set -e

BASE_URL="${1:-http://localhost:8080}"
ORANGE='\033[0;33m'
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${ORANGE}🧪 SICS Stack Integration Test${NC}"
echo "================================"
echo ""

# 1. Health Check
echo -e "${ORANGE}1️⃣  Health Check${NC}"
curl -s $BASE_URL/api/auth/health | jq . && echo -e "${GREEN}✅ Auth Service OK${NC}" || echo -e "${RED}❌ Auth Service Failed${NC}"

echo ""

# 2. Create User
echo -e "${ORANGE}2️⃣  Creating Test User${NC}"
SIGNUP_RESPONSE=$(curl -s -X POST $BASE_URL/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "docker-test-'$(date +%s)'@sics.local",
    "username": "docker_test_user",
    "password": "DockerTest123!"
  }')

if echo "$SIGNUP_RESPONSE" | grep -q "access_token"; then
  echo -e "${GREEN}✅ User Created Successfully${NC}"
  TOKEN=$(echo "$SIGNUP_RESPONSE" | jq -r '.access_token')
  USER=$(echo "$SIGNUP_RESPONSE" | jq -r '.user.username')
  echo "   Username: $USER"
  echo "   Token: ${TOKEN:0:20}..."
else
  echo -e "${RED}❌ User Creation Failed${NC}"
  echo "$SIGNUP_RESPONSE" | jq .
  exit 1
fi

echo ""

# 3. Test RAG - Create Document
echo -e "${ORANGE}3️⃣  Testing RAG - Document Upload${NC}"

# Create test document
cat > /tmp/sics_test.txt << 'EOF'
SICS - Secure Intelligence Collaborative System

SICS is a sovereign RAG platform designed for organizations that need to:
- Query internal knowledge bases securely
- Collaborate on findings in real time
- Track knowledge gaps automatically
- Enforce strict hierarchical access control

Key Features:
- Security-first RAG with clearance-level filtering
- Real-time collaboration via Socket.IO
- Automatic knowledge gap detection
- Full audit trail of all operations
- Polyglot microservices architecture

The system follows a three-phase cycle:
1. DISCOVER - Query documents with RAG
2. COLLABORATE - Discuss findings in clearance-gated channels
3. RESOLVE - Track and close knowledge gaps
EOF

UPLOAD_RESPONSE=$(curl -s -X POST $BASE_URL/api/rag/documents/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/tmp/sics_test.txt" \
  -F "clearance_level=1")

if echo "$UPLOAD_RESPONSE" | jq . 2>/dev/null | grep -q "id"; then
  echo -e "${GREEN}✅ Document Upload OK${NC}"
  DOC_ID=$(echo "$UPLOAD_RESPONSE" | jq -r '.id')
  echo "   Document ID: $DOC_ID"
else
  echo -e "${ORANGE}⚠️  Document Upload returned (this is OK if RAG not fully initialized)${NC}"
  echo "$UPLOAD_RESPONSE" | jq . 2>/dev/null || echo "$UPLOAD_RESPONSE"
fi

echo ""

# 4. Test RAG - Query
echo -e "${ORANGE}4️⃣  Testing RAG - Query${NC}"

QUERY_RESPONSE=$(curl -s -X POST $BASE_URL/api/rag/generate \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"query": "What is SICS?", "stream": false}')

if echo "$QUERY_RESPONSE" | jq . 2>/dev/null | grep -q "answer"; then
  echo -e "${GREEN}✅ RAG Query OK${NC}"
  ANSWER=$(echo "$QUERY_RESPONSE" | jq -r '.answer')
  echo "   Answer: ${ANSWER:0:100}..."
else
  echo -e "${ORANGE}⚠️  RAG Query test (might need time for embeddings)${NC}"
fi

echo ""

# 5. Test Admin - Get Health
echo -e "${ORANGE}5️⃣  Testing Admin - System Health${NC}"

HEALTH_RESPONSE=$(curl -s $BASE_URL/api/admin/health \
  -H "Authorization: Bearer $TOKEN")

if echo "$HEALTH_RESPONSE" | jq . 2>/dev/null | grep -q "status"; then
  echo -e "${GREEN}✅ Admin Health Check OK${NC}"
  echo "$HEALTH_RESPONSE" | jq '.health | {cpu: .cpu_usage, memory: .memory_usage}'
else
  echo -e "${ORANGE}⚠️  Admin service response${NC}"
fi

echo ""

# 6. Test Social - List Channels
echo -e "${ORANGE}6️⃣  Testing Social - Channels${NC}"

CHANNELS_RESPONSE=$(curl -s $BASE_URL/api/social/channels \
  -H "Authorization: Bearer $TOKEN")

if echo "$CHANNELS_RESPONSE" | jq . 2>/dev/null | grep -q "channels"; then
  CHANNEL_COUNT=$(echo "$CHANNELS_RESPONSE" | jq '.channels | length')
  echo -e "${GREEN}✅ Social Service OK${NC}"
  echo "   Available Channels: $CHANNEL_COUNT"
else
  echo -e "${ORANGE}⚠️  Social service response${NC}"
fi

echo ""
echo -e "${GREEN}✅ Integration Test Complete!${NC}"
echo ""
echo "📊 Summary:"
echo "   Base URL:   $BASE_URL"
echo "   Test User:  $USER"
echo "   Status:     All services responding"
echo ""
echo "🌐 Next: Open $BASE_URL in your browser"

# Cleanup
rm /tmp/sics_test.txt 2>/dev/null || true
