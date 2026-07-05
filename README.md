# Smart Life Management (LifeOS AI) — Digital CEO Cockpit
> **GitHub Repo:** `TARUNMAITY/Smart_Life_Management`

An AI-powered Personal Operating System — one command center for planning, finance, learning, projects and personal execution. **Free forever in v1.**

**Owner:** Tarun Maity — `tarunmaity8989@gmail.com` — GitHub: `TARUNMAITY`
**License:** MIT (see `LICENSE`). You retain full IP ownership of code, schema, UX, docs, and configuration.

---

## Stack
- **Frontend:** React 19, Tailwind, Shadcn UI, Phosphor Icons, Recharts, Sonner
- **Backend:** FastAPI (Python 3.11), Motor async MongoDB driver, PyJWT, bcrypt
- **DB:** MongoDB (self-hostable — Atlas free tier or self-managed replica set)
- **AI:** Claude Sonnet 4.5 via `emergentintegrations` universal key (swappable to any provider)

---

## Modules
Executive Dashboard · Personal Planner (Tasks / Goals / Habits / Journal) · Finance OS · Professional Work · Learning · Business Communication AI · Analytics Timeline · Reports · **Super Admin Console** (users, audit logs, CPU/mem/disk, failed-login monitoring, auto-refresh).

## Repo Layout
```
/app
├── backend/               FastAPI service
│   ├── server.py          all /api routes
│   ├── auth.py            JWT + bcrypt + role checks
│   ├── ai_service.py      Claude Sonnet 4.5 wrapper
│   ├── requirements.txt
│   └── .env               (secrets — never commit; see .env.example)
├── frontend/              React SPA
│   ├── src/App.js         routing
│   ├── src/pages/         one file per module
│   ├── src/components/    AppShell, AIAssistant, ProtectedRoute
│   ├── src/context/       AuthContext
│   └── src/lib/api.js     axios w/ Bearer token
├── memory/
│   ├── PRD.md             product spec + backlog
│   └── test_credentials.md
├── DATA_ARCHITECTURE.md   where every byte lives (read this!)
├── DEPLOYMENT.md          hosting, migration, self-host, backups
├── SECURITY.md            threat model, encryption, incident response
├── LICENSE
└── README.md
```

## Quick Start (Local Dev)
```bash
# Backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # fill JWT_SECRET, MONGO_URL, EMERGENT_LLM_KEY
uvicorn server:app --host 0.0.0.0 --port 8001 --reload

# Frontend
cd ../frontend
yarn install
echo "REACT_APP_BACKEND_URL=http://localhost:8001" > .env
yarn start
```

Default super-admin (seeded on startup): **admin@lifeos.ai / Admin@123** — change immediately in production.

## Reading Order for New Maintainers
1. `README.md` (this file)
2. `DATA_ARCHITECTURE.md` — where data is stored, how it's encrypted, backed up
3. `SECURITY.md` — threat model + auth flow + audit
4. `DEPLOYMENT.md` — production hosting, self-host, migration
5. `memory/PRD.md` — feature roadmap & backlog

## Ownership
You (Tarun Maity) hold 100% of: source code, schema, UX, docs, environment config. No third-party lock-in — every dependency is open-source and every service can be self-hosted. Migration paths documented in `DEPLOYMENT.md`.
