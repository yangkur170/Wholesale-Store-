# 🚀 Deployment Guide — Wholesale-Store

This app is deployed as **ONE Railway service**: the Node backend serves both
the REST API **and** the built React frontend (bundled into `backend/public`).
One service, one domain, one cost — no separate frontend host needed.

| Part | Where |
|------|-------|
| App + API + uploads logic | **Railway** service (root directory = `backend`) |
| Database | **Railway MySQL** plugin |
| Images | **Cloudinary** (CDN, persistent) |

---

## How it works

- The frontend is built (`frontend/dist`) and copied into **`backend/public`**,
  which is committed to git. The backend serves it as static files with an
  SPA fallback (see `backend/src/app.js`).
- Because the build is bundled, Railway only needs to deploy the `backend`
  folder (Root Directory = `backend`) — no monorepo build step required.
- The frontend calls the API on the **same domain** (`/api`), so there is no
  CORS setup and no `VITE_API_URL` needed in production.

---

## Railway service — environment variables

Set these on the **Wholesale-Store-** service (Variables → Raw Editor):

```
DB_DIALECT=mysql
MYSQL_URL=${{MySQL.MYSQL_URL}}
JWT_SECRET=<a long random string>
ADMIN_USERNAME=admin
ADMIN_PASSWORD=<your strong password>

# Image hosting (Cloudinary → Account Details in the Cloudinary dashboard)
CLOUDINARY_CLOUD_NAME=<your cloud name>
CLOUDINARY_API_KEY=<your api key>
CLOUDINARY_API_SECRET=<your api secret>
```

Plus add the **MySQL** database plugin in the same Railway project.
On first boot the server auto-creates the tables and the admin account.

**Service settings:** Root Directory = `backend` · Start = `npm start`.

Health check: `https://<your-domain>/api/health` → `{"status":"ok"}`

---

## ✍️ Updating the app later (important!)

Because the frontend is bundled into `backend/public`, after **any frontend
change** you must rebuild the bundle before pushing:

```bash
# from the repo root
npm run bundle        # builds frontend → copies into backend/public
git add -A
git commit -m "update"
git push              # Railway auto-deploys
```

Backend-only changes don't need `npm run bundle` — just commit & push.

---

## Local development

Two terminals:

```bash
# Terminal 1 — backend (http://localhost:5000)
cd backend && npm install && npm run dev

# Terminal 2 — frontend (http://localhost:5173, proxies /api to backend)
cd frontend && npm install && npm run dev
```

Local uses SQLite automatically (no MySQL needed); production uses MySQL.
