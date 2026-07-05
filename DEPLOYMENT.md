# Deployment & Ownership Guide

**Sole owner:** Tarun Maity (`tarunmaity8989@gmail.com`, GitHub `TARUNMAITY`).
This guide gives you full independence — nothing here locks you to any single
vendor.

---

## 1. Environment Variables

### `backend/.env` (never commit)
```
MONGO_URL="mongodb://localhost:27017"                     # or Atlas SRV URL
DB_NAME="lifeos"
CORS_ORIGINS="https://yourdomain.com"                     # exact origin(s), comma-sep
JWT_SECRET="<64-char hex — generate with: openssl rand -hex 32>"
ADMIN_EMAIL="admin@lifeos.ai"                             # change for prod
ADMIN_PASSWORD="<strong-password>"                        # change on first boot
EMERGENT_LLM_KEY="sk-emergent-…"                          # or ANTHROPIC_API_KEY
```

### `frontend/.env` (safe to commit values, but keep .env out of git)
```
REACT_APP_BACKEND_URL="https://api.yourdomain.com"
```

A committable template lives at `backend/.env.example` and `frontend/.env.example`.

---

## 2. Hosting Options (pick one — all give you 100% control)

### Option A — Fully self-hosted VPS (recommended for full ownership)
- **Server:** Hetzner CX22 / DigitalOcean $12 droplet / AWS Lightsail
- **DB:** MongoDB installed on same VM (small scale) or Atlas free tier
- **Reverse proxy:** Caddy or Nginx (auto-TLS via Let's Encrypt)
- **Process supervisor:** systemd or supervisor
- **DNS:** Cloudflare (free)
- Sample Caddyfile:
  ```
  yourdomain.com {
    reverse_proxy /api/* localhost:8001
    root * /var/www/lifeos-frontend/build
    file_server
    try_files {path} /index.html
  }
  ```

### Option B — Managed but portable (Fly.io / Railway / Render)
- Backend Dockerfile (add to `/app/backend/Dockerfile`):
  ```dockerfile
  FROM python:3.11-slim
  WORKDIR /app
  COPY requirements.txt .
  RUN pip install --no-cache-dir -r requirements.txt
  COPY . .
  CMD ["uvicorn","server:app","--host","0.0.0.0","--port","8001"]
  ```
- Frontend: `cd frontend && yarn build` → deploy `build/` to Cloudflare Pages,
  Vercel, Netlify, or serve from same VM.

### Option C — Kubernetes (current preview environment shape)
Already runs behind a K8s ingress that maps `/api/*` → backend:8001 and rest →
frontend:3000. Any managed K8s (GKE, EKS, DO Kubernetes) will accept the same
manifests.

---

## 3. Git & GitHub Setup (under your account `TARUNMAITY`)

The repo is designed to be committed as-is once you strip `.env` files.

```bash
cd /app
# create .gitignore (see below)
git init
git add .
git commit -m "chore: initial commit — LifeOS AI v1 MVP"
git branch -M main
git remote add origin git@github.com:TARUNMAITY/Smart_Life_Management.git
git push -u origin main
```

### `.gitignore` (essential)
```
backend/.env
frontend/.env
node_modules/
__pycache__/
*.pyc
.venv/
.DS_Store
build/
.emergent/
```

### GitHub Actions CI (optional — save as `.github/workflows/ci.yml`)
```yaml
name: ci
on: [push, pull_request]
jobs:
  backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: {python-version: '3.11'}
      - run: pip install -r backend/requirements.txt
      - run: python -m compileall backend
  frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: {node-version: '20'}
      - run: cd frontend && yarn install --frozen-lockfile && yarn build
```

> The Emergent platform can push this repo to your GitHub for you — use the
> **"Save to GitHub"** button in the Emergent UI (see the assistant's follow-up
> note or ask support). It uses OAuth against `TARUNMAITY` and creates the
> repository with the exact tree above.

---

## 4. First-Boot Checklist (Production)
1. Set strong `JWT_SECRET`, `ADMIN_PASSWORD` in `backend/.env`.
2. Point `MONGO_URL` at a private, TLS-only MongoDB (Atlas or self-hosted).
3. Set `CORS_ORIGINS` to the exact frontend origin(s).
4. Start backend → log will show `Seeded super_admin: <email>`.
5. Log in with seeded creds → change password (P0 backlog: add UI for this).
6. Wire an email provider for password reset (Resend / SES / SMTP).
7. Enable daily backups (`mongodump` cron — see `DATA_ARCHITECTURE.md § 3`).
8. Configure Cloudflare (or CDN) with rate-limit rules + WAF managed rules.

## 5. Migration Path (leave any provider)
Because everything is standard OSS:
- **DB:** `mongodump` from source → `mongorestore` to target.
- **Backend:** Any host running Python 3.11.
- **Frontend:** `yarn build` → any static host / CDN.
- **AI:** Replace `EMERGENT_LLM_KEY` with your own Anthropic/OpenAI/Gemini key
  in `backend/.env` — no code change required. Or point `ai_service.py` at a
  self-hosted model (Ollama, vLLM).

## 6. Recovery Runbook
| Failure | Action |
|---|---|
| Backend down | `sudo systemctl restart lifeos-backend` (or supervisor equiv.); tail logs |
| DB lost | `mongorestore --drop /backups/<latest>` |
| Compromise | Rotate `JWT_SECRET` + `ADMIN_PASSWORD` + `EMERGENT_LLM_KEY`; review audit logs |
| SSL expired | Caddy/Certbot renews automatically; check via `curl -vI` |
| High CPU | Admin Console shows real-time CPU/mem; scale VM or shard MongoDB |
