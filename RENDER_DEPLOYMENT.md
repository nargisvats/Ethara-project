# Deploying Ethara to Render.com

## Option 1: Using render.yaml (Automatic)

The `render.yaml` file in the root defines all services. Push to GitHub and connect via Render dashboard.

### Steps:

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Add render.yaml"
   git push
   ```

2. **Create Render Account**
   - Sign up at https://render.com

3. **Connect Repository**
   - Dashboard → "New +" → "Blueprint"
   - Select your GitHub repo
   - Render reads `render.yaml` and creates services automatically

4. **Set Environment Variables**
   - In Render Dashboard, go to the ethara-api service
   - Add **JWT_SECRET** (generate a long random string)
   - Add **FRONTEND_URL** (e.g., `https://ethara-web.onrender.com`)

5. **Deploy**
   - Render auto-deploys on push to main branch

---

## Option 2: Manual Setup (No render.yaml)

### Backend Service

1. Create new **Web Service** on Render
   - Connect GitHub repo
   - Root Directory: `backend`
   - Runtime: **Node**
   - Build Command: `npm install`
   - Start Command: `npx prisma migrate deploy && npm start`

2. Add PostgreSQL Database
   - New **PostgreSQL** database
   - Copy connection string

3. Environment Variables
   ```
   DATABASE_URL=<from PostgreSQL>
   JWT_SECRET=<generate random 32+ char string>
   FRONTEND_URL=<your frontend URL>
   PORT=4000
   NODE_ENV=production
   ```

### Frontend (Static Site)

1. Create new **Static Site** on Render
   - Connect GitHub repo
   - Root Directory: `frontend`
   - Build Command: `npm install && npm run build`
   - Publish Directory: `dist`

2. Environment Variables
   ```
   VITE_API_URL=<your backend service URL>
   ```

---

## Quick Reference: Package.json Scripts

**Backend:**
```json
"start": "node src/server.js",
"dev": "node --watch src/server.js",
"db:migrate": "prisma migrate deploy",
"db:seed": "node prisma/seed.js"
```

**Frontend:**
```json
"dev": "vite",
"build": "vite build",
"preview": "vite preview"
```

---

## Post-Deployment

1. **Run Seed (Optional)**
   ```bash
   # In Render Shell for backend service
   npm run db:seed
   ```
   This creates demo accounts (admin@demo.local / Admin123! and member@demo.local / Member123!)

2. **Update Frontend API URL**
   - If using Option 2, set `VITE_API_URL` in frontend env vars
   - If using render.yaml, update the `VITE_API_URL` value

3. **Test Health Check**
   ```bash
   curl https://ethara-api.onrender.com/health
   ```

---

## Troubleshooting

**502 Bad Gateway?**
- Check backend logs: Render Dashboard → ethara-api → Logs
- Ensure `DATABASE_URL` is set correctly
- Verify `JWT_SECRET` is at least 32 characters

**Frontend can't reach API?**
- Confirm `VITE_API_URL` points to correct backend URL
- Check CORS: backend allows frontend origin in `.env`

**Database connection fails?**
- Render PostgreSQL takes ~30s to initialize
- Redeploy if migration timeout occurs

---

## Free Tier Limitations

- Instances spin down after 15 min of inactivity (5-10s wake time)
- 0.5GB RAM per service
- Databases limited to 1GB
- For production, upgrade to Starter or higher

Upgrade pricing: https://render.com/pricing
