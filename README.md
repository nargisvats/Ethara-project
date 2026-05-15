# Ethara — Team Task Manager

Ethara is a full-stack team productivity app for managing projects, teams, and tasks with role-based access control.

- **Frontend:** React + Vite + Tailwind CSS
- **Backend:** Express + Prisma + PostgreSQL
- **Auth:** JWT-based login/sign-up with `ADMIN` and `MEMBER` roles
- **Features:** projects, task boards, member invites, status tracking, overdue alerts, dashboards

## Repository structure

- `backend/` — API service
  - Prisma schema and migrations
  - Express routes, authentication, authorization, and validations
- `frontend/` — React SPA
  - Pages for login, signup, dashboard, projects, tasks, and settings
  - API client, auth context, UI components
- `docker-compose.yml` — local PostgreSQL development database
- `render.yaml` — optional Render deployment blueprint

## Local development

### 1. Start the database

From the repo root:

```bash
docker compose up -d
```

This launches PostgreSQL on `localhost:5433`.

### 2. Backend setup

```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate deploy
npm run db:seed
npm run dev
```

- Backend URL: `http://localhost:4000`
- Health check: `GET /health`

### 3. Frontend setup

```bash
cd frontend
npm install
npm run dev
```

- Frontend URL: `http://localhost:5173`
- Vite proxies `/api` to `http://localhost:4000`

### Demo accounts

After seeding, use:

- `admin@demo.local` / `Admin123!` — Admin
- `member@demo.local` / `Member123!` — Member

New signups are created as `MEMBER`.

## Backend environment variables

Create `backend/.env` from `.env.example` and set:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/teamtasks?schema=public"
JWT_SECRET="your-long-random-secret"
PORT=4000
FRONTEND_URL="http://localhost:5173"
```

## Frontend environment variables

Create `frontend/.env` or use `.env.example`.

```env
VITE_API_URL=http://localhost:4000
```

For production, set `VITE_API_URL` to your deployed backend endpoint.

## API reference

### Auth

- `POST /api/auth/register`
  - Body: `{ email, password, name }`
- `POST /api/auth/login`
  - Body: `{ email, password }`
- `GET /api/auth/me`
- `PATCH /api/auth/me`
  - Body: `{ name }`
- `PATCH /api/auth/password`
  - Body: `{ currentPassword, newPassword }`

### Projects

- `GET /api/projects` — list owned / joined projects
- `POST /api/projects` — create a project
- `GET /api/projects/:id` — project details with members and tasks
- `PATCH /api/projects/:id` — update project (owner/admin)
- `DELETE /api/projects/:id` — delete project (owner/admin)
- `POST /api/projects/:id/members` — add project member by email
- `DELETE /api/projects/:id/members/:userId` — remove project member

### Tasks

- `GET /api/projects/:projectId/tasks` — list tasks for one project
- `POST /api/projects/:projectId/tasks` — create a task
- `GET /api/tasks` — list all accessible tasks
- `GET /api/tasks/:taskId` — get task details
- `PATCH /api/tasks/:taskId` — update a task
- `DELETE /api/tasks/:taskId` — delete a task

### Dashboard

- `GET /api/dashboard` — aggregated task stats and overdue summary

> All authenticated requests require `Authorization: Bearer <token>`.

## Deployment on Render

### Backend service

Use these values for the backend service:

- **Root Directory:** `backend`
- **Build Command:** `npm install`
- **Start Command:** `npx prisma migrate deploy && npm start`
- **Environment Variables:**
  - `DATABASE_URL`
  - `JWT_SECRET`
  - `FRONTEND_URL`
  - `PORT=4000`
  - `NODE_ENV=production`

### Frontend service

- **Root Directory:** `frontend`
- **Build Command:** `npm install && npm run build`
- **Publish Directory:** `dist`
- **Environment Variables:**
  - `VITE_API_URL=<backend public URL>`

### Render notes

- Ensure `DATABASE_URL` is configured for the backend service
- Ensure `JWT_SECRET` is set to a strong secret
- After backend is deployed, update `FRONTEND_URL` and `VITE_API_URL` to real Render URLs

## Notes

- The backend uses PostgreSQL via Prisma
- New users are assigned the `MEMBER` role by default
- Project owners and admins have privileged access
- The frontend uses React Router and an auth token stored in localStorage

## Available scripts

### Backend

```bash
npm run dev
npm start
npm run db:migrate
npm run db:seed
```

### Frontend

```bash
npm run dev
npm run build
npm run preview
```

## License

MIT
