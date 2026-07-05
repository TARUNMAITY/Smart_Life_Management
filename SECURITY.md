# Security Architecture

**Owner:** Tarun Maity — sole administrator, sole data controller.

## Threat Model
- Unauthorized account access (credential stuffing, brute force)
- Session hijacking / token theft
- Data leakage across users (multi-tenant isolation)
- Insider abuse (admin viewing user private data)
- LLM prompt/data exfiltration
- Denial of service

## Controls Implemented (v1)
| Control | Implementation |
|---|---|
| Password storage | bcrypt (cost 12), never logged |
| Auth token | JWT HS256, 24h TTL, `sub`+`role`+`email` claims |
| Brute-force lockout | 5 failed logins per `{ip}:{email}` → 15 min lockout (`login_attempts` collection) |
| Role-based access | `require_role("super_admin", "admin")` on all admin routes |
| Row-level isolation | Every user-scoped query filters by `user_id` |
| Audit trail | `audit_logs` for register/login (success + fail)/logout, includes IP |
| Input validation | Pydantic models on every endpoint |
| CORS | Configurable via `CORS_ORIGINS`; use exact origin in production |
| Password recovery | one-time `secrets.token_urlsafe(32)` token, 1h TTL, single-use, TTL-indexed |
| Transport | TLS terminated at ingress (Emergent preview) / Cloudflare (production) |
| Secret storage | `.env` files, never committed (see `.gitignore`) |
| Reset link delivery | logged to backend console in v1 — **wire SMTP/Resend before public launch** |

## Auth Flow
```
POST /api/auth/login  → { token, user }
                        ↑
                        Client stores token in localStorage
                        ↑
Every request         → Authorization: Bearer <token>
                        ↑
Backend               → jwt.decode → lookup user → attach `user` to request
```

Non-super_admin hitting `/api/admin/*` → **403** (verified in smoke tests).

## LLM Data Handling
- User prompts are sent to Anthropic Claude Sonnet 4.5 via the Emergent proxy.
- The Emergent LLM key can be replaced with a direct Anthropic/OpenAI/Gemini
  key at any time — see `ai_service.py`.
- No sensitive user PII is included in AI prompts by default. The Daily
  Briefing includes only counts, titles, and monthly totals — no journal
  contents, no txn notes.
- To route to a self-hosted / on-prem model (Ollama, vLLM), swap
  `ai_service.py::_chat()` — the interface is a single method.

## Recommended Hardening for Production
- [ ] Rotate `JWT_SECRET` — invalidates all sessions.
- [ ] Change seeded admin password (`ADMIN_PASSWORD` env, or via a future
      /api/auth/change-password endpoint).
- [ ] Enable TOTP 2FA for admin accounts (P0 backlog).
- [ ] Route emails through Resend / AWS SES for password reset.
- [ ] Set exact `CORS_ORIGINS` (not `*`) in production.
- [ ] Enable MongoDB Atlas IP allowlist + private-endpoint peering.
- [ ] Add WAF / rate-limit at CDN edge (Cloudflare, AWS WAF).
- [ ] Alert on `failed_logins` > threshold via Admin Console dashboard.

## Incident Response
1. **Suspected breach:** rotate `JWT_SECRET` immediately (kills all sessions),
   rotate `EMERGENT_LLM_KEY`, review `audit_logs` for last 30 days.
2. **Compromised account:** delete refresh state (there is none — access
   tokens auto-expire in 24h), force password reset.
3. **Ransomware / DB loss:** restore from latest `mongodump` (see
   `DATA_ARCHITECTURE.md § 3`).
