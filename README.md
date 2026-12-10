# FindIt AI — The Lost & Found Detective

**"Lost Something? Let AI Find It."**

Full-stack AI-powered Lost & Found platform featuring image intelligence, a configurable 7-factor weighted matching engine, six collaborative AI agents, zero-leak ownership verification, Socket.IO real-time notifications, interactive campus mapping, and administrator oversight.

## Architecture

- **Frontend**: React 19, Vite, Tailwind CSS, Lucide Icons, Framer Motion, Recharts, Leaflet/OpenStreetMap (`src/`)
- **Backend**: Node.js (ESM), Express.js, Mongoose/MongoDB (with automatic persistent JSON store fallback when `mongod` is unavailable), Socket.IO, JWT (`jsonwebtoken`), `bcryptjs`, Multer, Zod, Helmet, CORS, Express Rate Limit (`server/`)
- **AI**: Google GenAI SDK (`@google/genai` using `gemini-4-hydrogen`) on the backend with deterministic `DEMO` fallbacks when `GEMINI_API_KEY` is unset.

## Environment Variables

Copy `.env.example` (or `server/.env.example`) to `.env` and configure:

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/findit_ai
JWT_SECRET=
GEMINI_API_KEY=
CLIENT_URL=http://localhost:5173
MAX_FILE_SIZE=5242880
DEMO_MODE=true
DEMO_ADMIN_EMAIL=elena.vance@northbridge.edu
DEMO_ADMIN_PASSWORD=
```

## Running the Application

### Unified Full-Stack Mode (Frontend + Backend + Socket.IO on port 3000)

```bash
npm install
npm run dev
```

### Standalone Backend Mode (`server/`)

```bash
cd server
npm install
npm run seed   # Seeds 8 lost items, 8 found items, matches, recoveries, agents, and notifications
npm start      # Starts Express + Socket.IO on PORT (default 5000)
```

## Key API Endpoints

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`, `POST /api/auth/claim-admin`
- **Lost Items**: `POST /api/lost-items`, `GET /api/lost-items`, `GET /api/lost-items/my-reports`, `GET/PUT/DELETE /api/lost-items/:id`
- **Found Items**: `POST /api/found-items`, `GET /api/found-items`, `GET /api/found-items/my-reports`, `GET/PUT/DELETE /api/found-items/:id`
- **Matching**: `POST /api/matching/run`, `GET /api/matching`, `GET /api/matching/my-matches`, `GET /api/matching/:id`
- **Verification**: `POST /api/verification/:matchId/start`, `POST /api/verification/:matchId/submit`, `GET /api/verification/:matchId/status`, `GET /api/verification/pending`
- **Notifications**: `GET /api/notifications`, `PUT /api/notifications/:id/read`, `PUT /api/notifications/read-all`
- **Recovery**: `POST /api/recovery/:matchId/request`, `GET /api/recovery`, `GET /api/recovery/:id`, `PUT /api/recovery/:id/status`, `POST /api/recovery/:id/complete`
- **Analytics**: `GET /api/analytics/overview`, `/categories`, `/recoveries`, `/locations`, `/matching-performance`, `/agent-performance`
- **Admin**: `GET /api/admin/dashboard`, `/reports`, `/matches`, `/verifications`, `/users`, `/analytics`, `PUT /api/admin/verifications/:id/approve`, `PUT /api/admin/verifications/:id/reject`
- **Multi-Agent & Vision**: `GET /api/agents/activities`, `POST /api/agents/demo-run`, `POST /api/ai/analyze-image`

## Socket.IO Events

`lost:item:created`, `found:item:created`, `matching:started`, `matching:completed`, `agent:started`, `agent:activity`, `agent:completed`, `agent:failed`, `verification:required`, `verification:completed`, `notification:new`, `recovery:updated`.
