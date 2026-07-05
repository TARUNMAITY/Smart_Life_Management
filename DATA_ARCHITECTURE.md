# Data Architecture — Where Every Byte Lives

> **Ownership:** All data belongs to Tarun Maity. Nothing is shared with any
> third party except the LLM provider (only when the user explicitly asks the
> AI a question — and even that provider can be swapped).

---

## 1. Primary Data Store — MongoDB

**Connection:** `MONGO_URL` env var. Default local: `mongodb://localhost:27017`.
Recommended production: **MongoDB Atlas free tier (M0, 512 MB)** or self-hosted
replica set. TLS is enforced on Atlas by default.

**Database name:** value of `DB_NAME` env var (default `test_database`).

### Collections & what they hold
| Collection | Contains | Retention | PII? |
|---|---|---|---|
| `users` | id, email, `password_hash` (bcrypt), name, role, currency, created_at | forever | ✅ email, name |
| `login_attempts` | `{ip}:{email}`, count, locked_until | auto-expires 15 min | ✅ IP, email |
| `password_reset_tokens` | one-time token, expires_at, used flag | TTL index — auto-purged at expiry | 🚫 |
| `audit_logs` | user_id, action, resource, status, meta, ip, ts | forever (rotate manually) | ✅ IP |
| `tasks` | user-scoped: title, description, due_date, priority, status, tags | until user deletes | 🚫 |
| `goals` | user-scoped: title, framework (SMART/OKR/Atomic), progress, key_results | until user deletes | 🚫 |
| `habits` | user-scoped: name, cadence, target, checkins[] | until user deletes | 🚫 |
| `journal` | user-scoped: title, content, mood, tags | until user deletes | ⚠️ sensitive |
| `txns` | user-scoped: kind, amount, category, account, date, note | until user deletes | ⚠️ financial |
| `budgets` | user-scoped: category, monthly_limit, currency | until user deletes | 🚫 |
| `projects` | user-scoped: name, objective, priority, status, client | until user deletes | 🚫 |
| `learning` | user-scoped: title, provider, category, progress, notes | until user deletes | 🚫 |
| `ai_history` | user-scoped: session_id, prompt, response, ts | forever (delete on account close) | ⚠️ user-provided prompts |

### Indexes (created on startup)
- `users.email` — **unique**
- `password_reset_tokens.expires_at` — TTL (auto-delete at expiry)
- `login_attempts.identifier`
- `audit_logs.ts` — descending

### Data Isolation
Every user-scoped collection has a `user_id` field. Every read/write path
filters `{user_id: <current_user.id>}`. Admin endpoints are the only ones that
can span users, and they require role `super_admin` or `admin`
(`auth.require_role`).

---

## 2. File / Object Storage
**Not used in v1.** No user uploads, no images, no attachments. If added later
(e.g. document repository), the recommended path is S3-compatible storage
(AWS S3, Cloudflare R2, or self-hosted MinIO) with SSE-S3 server-side
encryption and per-user prefix keys.

## 3. Backups
- **Recommendation for production:** enable MongoDB Atlas continuous cloud
  backup (free tier includes 2 days snapshot retention). For self-hosted:
  ```bash
  # Daily dump (cron: 0 3 * * *)
  mongodump --uri="$MONGO_URL" --out=/backups/$(date +%F)
  # Optionally encrypt & ship offsite
  tar -czf - /backups/$(date +%F) | gpg -c > /offsite/$(date +%F).tar.gz.gpg
  ```
- **Restore:**
  ```bash
  mongorestore --uri="$MONGO_URL" --drop /backups/<date>/<db>
  ```
- **Verify quarterly** by restoring to a staging DB and running smoke tests.

## 4. Logs
- **Application logs:** stdout (captured by supervisor in the current pod:
  `/var/log/supervisor/backend.*.log`, `frontend.*.log`). In production ship to
  Grafana Loki, Datadog, or CloudWatch — **redact `password`, `token`, `Authorization`** in log shippers.
- **Audit logs:** stored in `audit_logs` collection — queryable from the Admin
  Console, visible only to super_admin.

## 5. AI Conversation History
- Every `/api/ai/ask` call is persisted in `ai_history` (user_id scoped).
- The LLM provider (Anthropic via Emergent proxy) may retain requests per its
  own retention policy — see `SECURITY.md § LLM Data Handling`.
- To fully purge a user's AI history: `db.ai_history.deleteMany({user_id: "<uid>"})`.

## 6. Encryption
| Layer | Mechanism | Notes |
|---|---|---|
| In transit | TLS 1.2+ | Terminated at the ingress / reverse proxy; MongoDB Atlas enforces TLS |
| At rest — MongoDB Atlas | AES-256 disk encryption | Default on Atlas |
| At rest — self-hosted DB | Enable WiredTiger encryption at rest | see MongoDB docs |
| Passwords | bcrypt (cost 12) | never stored plaintext, never logged |
| JWT | HS256 signed with `JWT_SECRET` | rotate secret to invalidate all sessions |
| Sensitive fields (journal, ai_history) | field-level encryption *(P1)* | recommend MongoDB CSFLE for v2 |

## 7. Data Export & Portability
- Every collection is plain JSON-serializable via `mongoexport`:
  ```bash
  mongoexport --uri="$MONGO_URL" --db="$DB_NAME" --collection=tasks --out=tasks.json
  ```
- User-facing export API (per-user `.zip` of all their data) is on the P1
  backlog — trivial to add via a new `/api/user/export` endpoint.

## 8. Right to be Forgotten
```javascript
// Delete a user and every trace
const uid = "<user_id>";
for (const c of ["tasks","goals","habits","journal","txns","budgets",
                 "projects","learning","ai_history","audit_logs"]) {
  db[c].deleteMany({user_id: uid});
}
db.users.deleteOne({_id: ObjectId(uid)});
```
