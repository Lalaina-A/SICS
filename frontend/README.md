# SICS Frontend

React + TypeScript + Vite frontend for the Secure Information Collaboration System.

## Features

- **Authentication**: JWT-based login/signup with optional 2FA
- **Real-time Chat**: Socket.IO powered team messaging
- **RAG Interface**: Chat with your knowledge base using Gemini AI
- **Document Management**: Upload documents for knowledge base enrichment
- **Gap Analysis**: Visualization of knowledge gaps in your documents
- **Admin Dashboard**: System monitoring, audit logs, service health

## Setup

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
npm install
```

### Environment Variables

Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

Configure the following variables:

```env
VITE_API_URL=http://localhost:3000
VITE_SOCKET_URL=http://localhost:3001
```

### Development

Start the development server:

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

### Build

Build for production:

```bash
npm run build
```

### Lint

Check code quality:

```bash
npm run lint
```

## Project Structure

```
src/
├── api/           # API client configuration
├── components/    # Reusable components
├── pages/         # Page components
├── store/         # Zustand state management
├── App.tsx        # Main app component
├── main.tsx       # Entry point
└── index.css      # Global styles
```

## Architecture

### State Management

Uses Zustand for auth state management:

```typescript
import { useAuthStore } from './store/authStore'

const { user, login, logout } = useAuthStore()
```

### API Integration

Axios client with automatic token refresh:

```typescript
import api from './api/client'

api.get('/path')
api.post('/path', data)
```

### Protected Routes

Wrap components with `ProtectedRoute`:

```typescript
<ProtectedRoute requiredRole={['ADMIN']}>
  <component />
</ProtectedRoute>
```

## Key Components

- **LoginPage**: Authentication page
- **SignupPage**: User registration
- **Dashboard**: Main hub with feature navigation
- **RAGChat**: AI-powered document Q&A
- **ChatPage**: Real-time messaging
- **DocumentUpload**: File upload interface
- **GapAnalysis**: Knowledge gap visualization
- **AdminDashboard**: System administration

## Api Integration Points

- `/auth/*` - Authentication
- `/rag/*` - RAG service endpoints
- `/chat/*` - Chat service
- `/documents/*` - Document management
- `/analytics/*` - Gap analysis
- `/audit/*` - Admin audit logs
- `/health/*` - System health

## Styling

Uses Material-UI (MUI) for components and styling. Customize theme in `vite.config.ts`.

## Socket.IO Events

Real-time chat uses Socket.IO:

- `send_message` - Send chat message
- `message` - Receive chat message
- `user_online` - User presence
- `user_offline` - User disconnect
