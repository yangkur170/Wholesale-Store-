# 🚀 Deployment Guide — Wholesale-Store

This guide deploys the system online so your client can use it from anywhere.

**Architecture (recommended free/cheap stack):**

| Part | Host | Why |
|------|------|-----|
| Backend API + Database + Image uploads | **Railway** | Node + MySQL + a persistent Volume for images, all in one place |
| Frontend (React) | **Vercel** or **Netlify** | Fast, free static hosting |

> You can use other hosts (Render, Fly.io, etc.) — the same env vars apply.

---

## 0) Push the code to GitHub

From the project root (`Web-Based System`):

```bash
git init
git add .
git commit -m "Wholesale-Store: initial deploy-ready version"
git branch -M main
git remote add origin https://github.com/yangkur170/Wholesale-Store-.git
git push -u origin main
```

`.env`, `node_modules`, `data/`, `uploads/`, and `dist/` are gitignored — good.

---

## 1) Backend + Database + Images → Railway

1. Go to **https://railway.app** → **New Project** → **Deploy from GitHub repo** → pick `Wholesale-Store-`.
2. Railway detects Node. Set the service **Root Directory** to `backend`.
   - Build command: `npm install`
   - Start command: `npm start`
3. **Add a database:** in the project, **New → Database → MySQL**. Railway creates it and exposes connection variables.
4. **Add a Volume (for image uploads to persist):**
   - Service → **Settings → Volumes → New Volume**
   - Mount path: `/app/backend/uploads`  (so uploaded photos survive restarts)
5. **Set environment variables** on the backend service (Variables tab):

   ```
   NODE_ENV=production
   DB_DIALECT=mysql
   MYSQL_HOST=${{MySQL.MYSQLHOST}}
   MYSQL_PORT=${{MySQL.MYSQLPORT}}
   MYSQL_DB=${{MySQL.MYSQLDATABASE}}
   MYSQL_USER=${{MySQL.MYSQLUSER}}
   MYSQL_PASSWORD=${{MySQL.MYSQLPASSWORD}}
   JWT_SECRET=<paste a long random string>
   ADMIN_USERNAME=admin
   ADMIN_PASSWORD=<choose a strong password>
   BACKEND_PUBLIC_URL=https://<your-railway-backend-domain>

   # Image hosting via Cloudinary (recommended — persistent CDN)
   CLOUDINARY_CLOUD_NAME=<your cloud name>
   CLOUDINARY_API_KEY=<your api key>
   CLOUDINARY_API_SECRET=<your api secret>
   ```

   > With Cloudinary set, you do NOT need the uploads Volume (step 4) —
   > images are stored on Cloudinary's CDN. Find these 3 values in your
   > Cloudinary dashboard → Account Details.

   > The `${{MySQL.*}}` references auto-link Railway's MySQL plugin.
   > Get `BACKEND_PUBLIC_URL` from the service **Settings → Networking → Generate Domain**, then paste it back here.

6. Deploy. The server auto-creates the tables and the admin account on first boot.
   Test: open `https://<your-backend-domain>/api/health` → should return `{"status":"ok"}`.

---

## 2) Frontend → Vercel (or Netlify)

### Vercel
1. Go to **https://vercel.com** → **Add New → Project** → import `Wholesale-Store-`.
2. **Root Directory:** `frontend`
3. Framework preset: **Vite** (build `npm run build`, output `dist`).
4. **Environment Variable:**
   ```
   VITE_API_URL=https://<your-railway-backend-domain>
   ```
5. Deploy. `vercel.json` already handles SPA routing.

### Netlify (alternative)
1. **https://netlify.com** → **Add new site → Import from Git** → pick the repo.
2. **Base directory:** `frontend`  • Build: `npm run build`  • Publish: `frontend/dist`
3. Add env var `VITE_API_URL=https://<your-railway-backend-domain>`.
4. Deploy. `netlify.toml` handles SPA routing.

---

## 3) First login

Open your frontend URL and log in with the admin account you set
(`ADMIN_USERNAME` / `ADMIN_PASSWORD`). Then open **Settings** to enter the
real shop name, logo, and contract terms.

---

## Notes & tips

- **Change the admin password** after first login (or set a strong `ADMIN_PASSWORD`).
- **Images:** uploads are stored on the Railway Volume and served as absolute
  URLs via `BACKEND_PUBLIC_URL`. If you skip the Volume, images are lost on redeploy.
- **CORS** is open by default so the frontend can call the API. To restrict it,
  you can later limit origins in `backend/src/app.js`.
- **Switching DB:** the app uses Sequelize, so it runs on SQLite (local) or
  MySQL (production) by changing only `DB_DIALECT` + the `MYSQL_*` vars.
- **Custom domain:** both Vercel/Netlify and Railway let you attach your own domain.
