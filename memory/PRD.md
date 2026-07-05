# LifeOS AI — Product Requirements Document

## Original Problem Statement
Build a production-ready, enterprise-grade AI-powered Personal Operating System
("LifeOS AI") — a unified life, career, finance, learning, business and
productivity platform. Modular, scalable, secure. Includes a Super Admin console
with audit logs, system health monitoring, security alerts, and user isolation.

## Architecture (MVP v1)
- **Frontend**: React 19 + Tailwind + Shadcn UI + Phosphor Icons + Recharts + Sonner toasts. Bearer-token auth via `localStorage`.
- **Backend**: FastAPI + Motor (MongoDB) + bcrypt + PyJWT. `/api/*` routes.
- **AI**: Claude Sonnet 4.5 via `emergentintegrations` (EMERGENT_LLM_KEY).
- **Design**: Dark "Command Center" — `#05070A` base, `#0055FF` brand, Space Grotesk display, Manrope body, JetBrains Mono for data.

## User Personas
- **Super Admin (Owner)** — full visibility, seeded on startup.
- **User** — self-registered, sees only their own data.

## Implemented (2026-07-05)
- JWT auth w/ roles, brute-force lockout, password recovery, audit logs.
- Executive Dashboard: 4 KPI tiles, AI daily briefing, life-balance radar, finance snapshot, module counters, overdue-task alert.
- Planner: Tasks, Goals (SMART/OKR/Atomic), Habits with 14-day heatmap check-ins, Journal.
- Finance OS: Income/Expense/Investment logging, monthly KPIs, category pie chart, transaction table.
- Work: Project kanban with priority + status.
- Learning: Skill tracker with progress sliders.
- Communication AI: 6 templates (Email, Minutes, Proposal, Exec Summary, Interview Prep, Negotiation) powered by Claude.
- Analytics: 60-day timeline across tasks / goals / finance.
- Reports: Daily → Yearly aggregates with JSON download.
- Admin Console: Users, audit logs (last 100), CPU/memory/disk, failed-login counter.
- Floating AI Assistant drawer.

## Backlog (P0 / next)
- P0: 2FA (TOTP), email verification, password-reset email delivery (currently logged to console).
- P0: Real-time streaming for AI Assistant (SSE endpoint exists — wire to UI).
- P0: Investment portfolio module (stocks/MF/ETF with compound projections).
- P1: WBS / critical-path for Projects.
- P1: Sales Intelligence Platform (leads, opportunity scoring, s-BOM, CLV).
- P1: Flashcards / Feynman workflow for Learning.
- P1: PDF export for reports.
- P2: Natural-language timeline search ("What did I do 15 days ago?").
- P2: Health module + Habit atomic streaks.
- P2: Vision board / decision log / personal CRM.
- P2: PWA offline shell + push notifications for Admin alerts.

## Credentials
See `/app/memory/test_credentials.md`.
