# Ethara — Team Task Manager

Full-stack team task manager with **signup / login**, **projects & teams**, **tasks** (assign, status, due dates), **dashboard** (status mix + overdue), and **role-based access control** (global **Admin** vs **Member**). Project owners manage their team; admins have full visibility.

## Repository layout

- `backend/` — Node.js **Express** REST API, **Prisma** + **PostgreSQL**, JWT auth, Zod validation  
- `frontend/` — **React** (Vite) SPA with **Tailwind CSS v4**, responsive UI  

## Quick start (local)

### 1. Database

From the repo root:

```bash
docker compose up -d
```

This starts PostgreSQL on **`localhost:5433`** (mapped from container port 5432; avoids clashes with a local Postgres on 5432). User/password/db: `postgres` / `postgres` / `teamtasks`.

### 2. Backend

```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate deploy
npm run db:seed
npm run dev
```

API: `http://localhost:4000` · Health: `GET /health`

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

App: `http://localhost:5173` — Vite proxies `/api` to the backend.

### Demo accounts (after seed)

| Email | Password | Role |
|-------|----------|------|
| `admin@demo.local` | `Admin123!` | Admin |
| `member@demo.local` | `Member123!` | Member |

New signups are **Member** by default.

## Railway deployment (required for submission)

### Backend service

1. New **Railway** project → **Deploy from GitHub** (this repo).  
2. Add **PostgreSQL** plugin; copy its **`DATABASE_URL`** into the backend service variables.  
3. Set service **root directory** to `backend`.  
4. Variables: `JWT_SECRET` (long random string), `FRONTEND_URL` (your frontend origin, e.g. `https://your-app.vercel.app` or second Railway URL).  
5. **Build**: `npm install` (postinstall runs `prisma generate`).  
6. **Start**: `npx prisma migrate deploy && node src/server.js` (or `npm start` after adding migrate to release command in Railway).  
7. **Release command** (recommended on Railway): `npx prisma migrate deploy`  
8. **Start command**: `npm start`  

Run seed once from Railway shell if you want demo users: `npm run db:seed`

### Frontend service

1. Second Railway service (or Vite static host) with **root** `frontend`.  
2. Build: `npm install && npm run build`  
3. Set **`VITE_API_URL`** to your **public backend URL** (e.g. `https://your-api.up.railway.app`) **before** build, or use same-origin if you serve the SPA from the API (see below).

### Optional: single URL (API serves SPA)

Build the frontend, then start the API with:

`SERVE_STATIC=../frontend/dist` (path relative to `backend` cwd on the server — adjust in Railway to the actual built `dist` path).

Ensure `FRONTEND_URL` matches the public URL users open in the browser.

## API overview

| Method | Path | Notes |
|--------|------|--------|
| POST | `/api/auth/register` | Body: `email`, `password`, `name` |
| POST | `/api/auth/login` | Returns JWT |
| GET | `/api/auth/me` | Bearer token |
| PATCH | `/api/auth/me` | Update display `name` |
| PATCH | `/api/auth/password` | Body: `currentPassword`, `newPassword` |
| GET/POST | `/api/projects` | List (optional `?q=` name search) / create (creator = owner) |
| GET/PATCH/DELETE | `/api/projects/:id` | Owner or admin |
| POST/DELETE | `/api/projects/:id/members` | Owner or admin; add by `email` |
| POST | `/api/projects/:id/tasks` | Body: `title`, optional `description`, `status`, `priority` (`LOW`/`MEDIUM`/`HIGH`), `dueDate`, `assigneeId` |
| GET | `/api/tasks` | List tasks across accessible projects |
| GET | `/api/tasks/:taskId` | Get a single task, project access required |
| PATCH/DELETE | `/api/tasks/:taskId` | Members update fields including `priority`; delete: owner/admin or creator |

`Authorization: Bearer <token>` on all `/api/*` except register/login.

## Submission checklist

- [ ] Live URL (Railway)  
- [ ] GitHub repo link  
- [ ] This README  
- [ ] 2–5 minute demo video  

## Tech choices

- **PostgreSQL** for relational data (users ↔ projects ↔ members ↔ tasks).  
- **JWT** for stateless auth.  
- **RBAC**: `ADMIN` sees all projects; `MEMBER` sees owned or joined projects. Project **owners** manage membership and project lifecycle regardless of global role (unless you only use admin-owned projects — both patterns are supported).

## License

MIT (adjust for your course / organization if needed).
