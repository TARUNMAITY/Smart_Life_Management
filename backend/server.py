"""LifeOS AI - Main FastAPI server."""
from dotenv import load_dotenv
from pathlib import Path
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import time
import logging
import platform
import psutil  # if not installed, fallback below
from datetime import datetime, timezone, timedelta
from typing import Optional, List, Any
from bson import ObjectId

from fastapi import FastAPI, APIRouter, Depends, HTTPException, Request, Response
from fastapi.responses import StreamingResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr, Field, ConfigDict

from auth import (
    hash_password, verify_password, create_access_token,
    get_current_user, require_role,
)
from ai_service import generate_text, stream_text

# ---------- DB ----------
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

# ---------- APP ----------
app = FastAPI(title="LifeOS AI")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO,
                    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
log = logging.getLogger("lifeos")


# ---------- helpers ----------
def oid(v: str) -> ObjectId:
    try:
        return ObjectId(v)
    except Exception:
        raise HTTPException(400, "Invalid id")


def clean(doc: dict) -> dict:
    if not doc:
        return doc
    doc["id"] = str(doc.pop("_id"))
    doc.pop("password_hash", None)
    return doc


async def audit(user_id: Optional[str], action: str, resource: str,
                status: str = "success", meta: Optional[dict] = None,
                ip: Optional[str] = None):
    await db.audit_logs.insert_one({
        "user_id": user_id,
        "action": action,
        "resource": resource,
        "status": status,
        "meta": meta or {},
        "ip": ip,
        "ts": datetime.now(timezone.utc).isoformat(),
    })


# ---------- Models ----------
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str = Field(min_length=1, max_length=80)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class ForgotIn(BaseModel):
    email: EmailStr


class ResetIn(BaseModel):
    token: str
    password: str = Field(min_length=6)


class TaskIn(BaseModel):
    title: str
    description: Optional[str] = ""
    due_date: Optional[str] = None
    priority: str = "medium"  # low|medium|high|critical
    status: str = "pending"    # pending|in_progress|done
    tags: List[str] = []
    project_id: Optional[str] = None


class GoalIn(BaseModel):
    title: str
    description: Optional[str] = ""
    framework: str = "SMART"   # SMART|OKR|ATOMIC
    target_date: Optional[str] = None
    key_results: List[str] = []
    progress: int = 0          # 0-100
    category: str = "personal"


class HabitIn(BaseModel):
    name: str
    cadence: str = "daily"     # daily|weekly
    target_per_period: int = 1
    color: str = "#10B981"


class HabitCheckIn(BaseModel):
    date: str  # YYYY-MM-DD


class JournalIn(BaseModel):
    title: Optional[str] = ""
    content: str
    mood: Optional[str] = None
    tags: List[str] = []


class TxnIn(BaseModel):
    kind: str            # income|expense|investment
    amount: float
    category: str
    account: str = "cash"
    note: Optional[str] = ""
    date: Optional[str] = None  # YYYY-MM-DD
    currency: str = "INR"


class BudgetIn(BaseModel):
    category: str
    monthly_limit: float
    currency: str = "INR"


class ProjectIn(BaseModel):
    name: str
    objective: Optional[str] = ""
    priority: str = "medium"
    status: str = "active"
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    client: Optional[str] = ""


class LearningIn(BaseModel):
    title: str
    provider: Optional[str] = ""
    category: Optional[str] = ""
    status: str = "in_progress"  # planned|in_progress|done
    progress: int = 0
    notes: Optional[str] = ""


class AIAskIn(BaseModel):
    prompt: str
    system: Optional[str] = None
    session_id: Optional[str] = None


# ---------- Startup ----------
@app.on_event("startup")
async def _startup():
    # indexes
    await db.users.create_index("email", unique=True)
    await db.password_reset_tokens.create_index("expires_at", expireAfterSeconds=0)
    await db.login_attempts.create_index("identifier")
    await db.audit_logs.create_index([("ts", -1)])
    # seed super admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@lifeos.ai")
    admin_password = os.environ.get("ADMIN_PASSWORD", "Admin@123")
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Super Admin",
            "role": "super_admin",
            "currency": "INR",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        log.info("Seeded super_admin: %s", admin_email)
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password),
                      "role": "super_admin"}}
        )


@app.on_event("shutdown")
async def _shutdown():
    client.close()


# ---------- Auth routes ----------
@api.post("/auth/register")
async def register(payload: RegisterIn, request: Request):
    email = payload.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Email already registered")
    doc = {
        "email": email,
        "password_hash": hash_password(payload.password),
        "name": payload.name,
        "role": "user",
        "currency": "INR",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    res = await db.users.insert_one(doc)
    uid = str(res.inserted_id)
    token = create_access_token(uid, email, "user")
    await audit(uid, "register", "auth",
                ip=request.client.host if request.client else None)
    return {"token": token, "user": {"id": uid, "email": email,
                                     "name": payload.name, "role": "user",
                                     "currency": "INR"}}


@api.post("/auth/login")
async def login(payload: LoginIn, request: Request):
    email = payload.email.lower()
    ip = request.client.host if request.client else "unknown"
    ident = f"{ip}:{email}"
    # brute force lockout
    attempt = await db.login_attempts.find_one({"identifier": ident})
    if attempt and attempt.get("count", 0) >= 5:
        locked_until = attempt.get("locked_until")
        if locked_until and datetime.fromisoformat(locked_until) > datetime.now(timezone.utc):
            raise HTTPException(429, "Too many attempts. Try again later.")
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        await db.login_attempts.update_one(
            {"identifier": ident},
            {"$inc": {"count": 1},
             "$set": {"locked_until":
                      (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()}},
            upsert=True,
        )
        await audit(None, "login", "auth", status="failed",
                    meta={"email": email}, ip=ip)
        raise HTTPException(401, "Invalid email or password")
    await db.login_attempts.delete_one({"identifier": ident})
    uid = str(user["_id"])
    token = create_access_token(uid, email, user["role"])
    await audit(uid, "login", "auth", ip=ip)
    return {"token": token, "user": {
        "id": uid, "email": user["email"], "name": user["name"],
        "role": user["role"], "currency": user.get("currency", "INR"),
    }}


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user


@api.post("/auth/logout")
async def logout(user: dict = Depends(get_current_user), request: Request = None):
    await audit(user["id"], "logout", "auth",
                ip=request.client.host if request and request.client else None)
    return {"ok": True}


@api.post("/auth/forgot-password")
async def forgot(payload: ForgotIn):
    import secrets
    user = await db.users.find_one({"email": payload.email.lower()})
    if user:
        token = secrets.token_urlsafe(32)
        await db.password_reset_tokens.insert_one({
            "token": token, "user_id": str(user["_id"]),
            "expires_at": datetime.now(timezone.utc) + timedelta(hours=1),
            "used": False,
        })
        log.info("Password reset link for %s: /reset-password?token=%s",
                 payload.email, token)
    return {"ok": True}


@api.post("/auth/reset-password")
async def reset(payload: ResetIn):
    row = await db.password_reset_tokens.find_one({"token": payload.token})
    if not row or row.get("used"):
        raise HTTPException(400, "Invalid or used token")
    if row["expires_at"] < datetime.now(timezone.utc):
        raise HTTPException(400, "Token expired")
    await db.users.update_one({"_id": ObjectId(row["user_id"])},
                              {"$set": {"password_hash": hash_password(payload.password)}})
    await db.password_reset_tokens.update_one({"_id": row["_id"]},
                                              {"$set": {"used": True}})
    return {"ok": True}


# ---------- Generic user-scoped CRUD helper ----------
async def _list(coll: str, user_id: str, limit: int = 200):
    docs = await db[coll].find({"user_id": user_id}).sort("created_at", -1).to_list(limit)
    return [clean(d) for d in docs]


async def _create(coll: str, user_id: str, data: dict):
    data["user_id"] = user_id
    data["created_at"] = datetime.now(timezone.utc).isoformat()
    res = await db[coll].insert_one(data)
    doc = await db[coll].find_one({"_id": res.inserted_id})
    return clean(doc)


async def _update(coll: str, user_id: str, item_id: str, data: dict):
    await db[coll].update_one({"_id": oid(item_id), "user_id": user_id},
                              {"$set": data})
    doc = await db[coll].find_one({"_id": oid(item_id), "user_id": user_id})
    if not doc:
        raise HTTPException(404, "Not found")
    return clean(doc)


async def _delete(coll: str, user_id: str, item_id: str):
    res = await db[coll].delete_one({"_id": oid(item_id), "user_id": user_id})
    return {"deleted": res.deleted_count}


# ---------- Tasks ----------
@api.get("/tasks")
async def list_tasks(user=Depends(get_current_user)):
    return await _list("tasks", user["id"])


@api.post("/tasks")
async def create_task(body: TaskIn, user=Depends(get_current_user)):
    return await _create("tasks", user["id"], body.model_dump())


@api.patch("/tasks/{item_id}")
async def update_task(item_id: str, body: TaskIn, user=Depends(get_current_user)):
    return await _update("tasks", user["id"], item_id, body.model_dump())


@api.delete("/tasks/{item_id}")
async def delete_task(item_id: str, user=Depends(get_current_user)):
    return await _delete("tasks", user["id"], item_id)


# ---------- Goals ----------
@api.get("/goals")
async def list_goals(user=Depends(get_current_user)):
    return await _list("goals", user["id"])


@api.post("/goals")
async def create_goal(body: GoalIn, user=Depends(get_current_user)):
    return await _create("goals", user["id"], body.model_dump())


@api.patch("/goals/{item_id}")
async def update_goal(item_id: str, body: GoalIn, user=Depends(get_current_user)):
    return await _update("goals", user["id"], item_id, body.model_dump())


@api.delete("/goals/{item_id}")
async def delete_goal(item_id: str, user=Depends(get_current_user)):
    return await _delete("goals", user["id"], item_id)


# ---------- Habits ----------
@api.get("/habits")
async def list_habits(user=Depends(get_current_user)):
    return await _list("habits", user["id"])


@api.post("/habits")
async def create_habit(body: HabitIn, user=Depends(get_current_user)):
    d = body.model_dump()
    d["checkins"] = []
    return await _create("habits", user["id"], d)


@api.post("/habits/{item_id}/checkin")
async def habit_checkin(item_id: str, body: HabitCheckIn, user=Depends(get_current_user)):
    doc = await db.habits.find_one({"_id": oid(item_id), "user_id": user["id"]})
    if not doc:
        raise HTTPException(404, "Not found")
    checkins = set(doc.get("checkins", []))
    if body.date in checkins:
        checkins.remove(body.date)
    else:
        checkins.add(body.date)
    await db.habits.update_one({"_id": oid(item_id)},
                               {"$set": {"checkins": sorted(checkins)}})
    updated = await db.habits.find_one({"_id": oid(item_id)})
    return clean(updated)


@api.delete("/habits/{item_id}")
async def delete_habit(item_id: str, user=Depends(get_current_user)):
    return await _delete("habits", user["id"], item_id)


# ---------- Journal ----------
@api.get("/journal")
async def list_journal(user=Depends(get_current_user)):
    return await _list("journal", user["id"])


@api.post("/journal")
async def create_journal(body: JournalIn, user=Depends(get_current_user)):
    return await _create("journal", user["id"], body.model_dump())


@api.delete("/journal/{item_id}")
async def delete_journal(item_id: str, user=Depends(get_current_user)):
    return await _delete("journal", user["id"], item_id)


# ---------- Finance ----------
@api.get("/finance/txns")
async def list_txns(user=Depends(get_current_user)):
    return await _list("txns", user["id"], limit=1000)


@api.post("/finance/txns")
async def create_txn(body: TxnIn, user=Depends(get_current_user)):
    d = body.model_dump()
    if not d.get("date"):
        d["date"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    return await _create("txns", user["id"], d)


@api.delete("/finance/txns/{item_id}")
async def delete_txn(item_id: str, user=Depends(get_current_user)):
    return await _delete("txns", user["id"], item_id)


@api.get("/finance/budgets")
async def list_budgets(user=Depends(get_current_user)):
    return await _list("budgets", user["id"])


@api.post("/finance/budgets")
async def create_budget(body: BudgetIn, user=Depends(get_current_user)):
    return await _create("budgets", user["id"], body.model_dump())


@api.delete("/finance/budgets/{item_id}")
async def delete_budget(item_id: str, user=Depends(get_current_user)):
    return await _delete("budgets", user["id"], item_id)


@api.get("/finance/summary")
async def finance_summary(user=Depends(get_current_user)):
    txns = await db.txns.find(
        {"user_id": user["id"]},
        {"kind": 1, "amount": 1, "date": 1, "category": 1},
    ).to_list(2000)
    now = datetime.now(timezone.utc)
    month = now.strftime("%Y-%m")
    income = sum(t["amount"] for t in txns
                 if t.get("kind") == "income" and (t.get("date") or "").startswith(month))
    expense = sum(t["amount"] for t in txns
                  if t.get("kind") == "expense" and (t.get("date") or "").startswith(month))
    invested = sum(t["amount"] for t in txns
                   if t.get("kind") == "investment" and (t.get("date") or "").startswith(month))
    total_income = sum(t["amount"] for t in txns if t.get("kind") == "income")
    total_expense = sum(t["amount"] for t in txns if t.get("kind") == "expense")
    total_invested = sum(t["amount"] for t in txns if t.get("kind") == "investment")
    net_worth = total_income - total_expense
    # by category expense breakdown (this month)
    by_cat: dict[str, float] = {}
    for t in txns:
        if t.get("kind") == "expense" and (t.get("date") or "").startswith(month):
            by_cat[t["category"]] = by_cat.get(t["category"], 0) + t["amount"]
    return {
        "month": month, "income": income, "expense": expense,
        "invested": invested, "savings": income - expense,
        "net_worth": net_worth, "total_invested": total_invested,
        "expense_by_category": [{"category": k, "amount": v}
                                for k, v in sorted(by_cat.items(), key=lambda x: -x[1])],
    }


# ---------- Projects (Work) ----------
@api.get("/projects")
async def list_projects(user=Depends(get_current_user)):
    return await _list("projects", user["id"])


@api.post("/projects")
async def create_project(body: ProjectIn, user=Depends(get_current_user)):
    return await _create("projects", user["id"], body.model_dump())


@api.patch("/projects/{item_id}")
async def update_project(item_id: str, body: ProjectIn, user=Depends(get_current_user)):
    return await _update("projects", user["id"], item_id, body.model_dump())


@api.delete("/projects/{item_id}")
async def delete_project(item_id: str, user=Depends(get_current_user)):
    return await _delete("projects", user["id"], item_id)


# ---------- Learning ----------
@api.get("/learning")
async def list_learning(user=Depends(get_current_user)):
    return await _list("learning", user["id"])


@api.post("/learning")
async def create_learning(body: LearningIn, user=Depends(get_current_user)):
    return await _create("learning", user["id"], body.model_dump())


@api.patch("/learning/{item_id}")
async def update_learning(item_id: str, body: LearningIn, user=Depends(get_current_user)):
    return await _update("learning", user["id"], item_id, body.model_dump())


@api.delete("/learning/{item_id}")
async def delete_learning(item_id: str, user=Depends(get_current_user)):
    return await _delete("learning", user["id"], item_id)


# ---------- AI Assistant ----------
DEFAULT_SYSTEM = (
    "You are LifeOS AI — a proactive Digital CEO for the user's life. "
    "You act as strategist, financial advisor, career coach, learning mentor, "
    "and productivity advisor. Be concise, direct, and prescriptive. Use short "
    "bullets when listing actions. Assume the user wants concrete next steps."
)


@api.post("/ai/ask")
async def ai_ask(body: AIAskIn, user=Depends(get_current_user)):
    system = body.system or DEFAULT_SYSTEM
    sess = body.session_id or f"user:{user['id']}"
    text = await generate_text(sess, system, body.prompt)
    await db.ai_history.insert_one({
        "user_id": user["id"], "session_id": sess,
        "prompt": body.prompt, "response": text,
        "ts": datetime.now(timezone.utc).isoformat(),
    })
    return {"response": text}


@api.post("/ai/stream")
async def ai_stream(body: AIAskIn, user=Depends(get_current_user)):
    system = body.system or DEFAULT_SYSTEM
    sess = body.session_id or f"user:{user['id']}"

    async def gen():
        try:
            async for chunk in stream_text(sess, system, body.prompt):
                yield f"data: {chunk}\n\n"
        except Exception as e:
            yield f"data: [error] {str(e)}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(gen(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache",
                                      "X-Accel-Buffering": "no"})


@api.post("/ai/briefing")
async def ai_briefing(user=Depends(get_current_user)):
    """Personalized daily briefing pulling tasks/goals/finance context."""
    tasks = await db.tasks.find({"user_id": user["id"],
                                 "status": {"$ne": "done"}}).to_list(20)
    goals = await db.goals.find({"user_id": user["id"]}).to_list(10)
    txns = await db.txns.find({"user_id": user["id"]}).to_list(100)
    month = datetime.now(timezone.utc).strftime("%Y-%m")
    exp = sum(t["amount"] for t in txns if t.get("kind") == "expense"
              and (t.get("date") or "").startswith(month))
    inc = sum(t["amount"] for t in txns if t.get("kind") == "income"
              and (t.get("date") or "").startswith(month))
    ctx = (
        f"User: {user['name']}. Currency: {user.get('currency', 'INR')}.\n"
        f"Open tasks ({len(tasks)}): "
        + "; ".join([f"[{t.get('priority')}] {t.get('title')}" for t in tasks[:10]])
        + f"\nActive goals ({len(goals)}): "
        + "; ".join([f"{g.get('title')} ({g.get('progress', 0)}%)" for g in goals[:8]])
        + f"\nThis-month income: {inc:.0f}, expense: {exp:.0f}, net: {inc - exp:.0f}.\n"
        "Produce a 3-part briefing: (1) Executive Summary in 2 lines, "
        "(2) Top 3 priorities for today with rationale, (3) One risk & one "
        "opportunity. Use tight, formatted markdown."
    )
    text = await generate_text(f"briefing:{user['id']}",
                               "You are LifeOS AI Chief of Staff.", ctx)
    return {"briefing": text,
            "context": {"open_tasks": len(tasks),
                        "active_goals": len(goals),
                        "month_income": inc,
                        "month_expense": exp}}


# ---------- Dashboard summary ----------
@api.get("/dashboard/summary")
async def dashboard_summary(user=Depends(get_current_user)):
    uid = user["id"]
    tasks = await db.tasks.find(
        {"user_id": uid}, {"status": 1, "due_date": 1}
    ).to_list(500)
    goals = await db.goals.find(
        {"user_id": uid}, {"progress": 1}
    ).to_list(200)
    habits = await db.habits.find(
        {"user_id": uid}, {"checkins": 1}
    ).to_list(200)
    projects = await db.projects.find(
        {"user_id": uid}, {"status": 1}
    ).to_list(200)
    learning = await db.learning.find(
        {"user_id": uid}, {"status": 1}
    ).to_list(200)

    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    open_tasks = [t for t in tasks if t.get("status") != "done"]
    overdue = [t for t in open_tasks if t.get("due_date") and t["due_date"] < today]
    done_today = [t for t in tasks if t.get("status") == "done"]
    avg_goal_progress = (sum(g.get("progress", 0) for g in goals) / len(goals)) if goals else 0
    active_projects = [p for p in projects if p.get("status") == "active"]

    # habit consistency (last 7 days)
    from datetime import date, timedelta as td
    days = [(date.today() - td(days=i)).isoformat() for i in range(7)]
    total_slots = len(habits) * 7 if habits else 0
    hits = 0
    for h in habits:
        cs = set(h.get("checkins", []))
        hits += sum(1 for d in days if d in cs)
    habit_consistency = round((hits / total_slots) * 100) if total_slots else 0

    productivity = min(100, round(
        (len(done_today) * 10 + habit_consistency * 0.5 +
         (100 - len(overdue) * 5)) / 3
    ))
    productivity = max(0, productivity)

    return {
        "counts": {
            "open_tasks": len(open_tasks),
            "overdue": len(overdue),
            "goals": len(goals),
            "habits": len(habits),
            "active_projects": len(active_projects),
            "learning_items": len(learning),
        },
        "avg_goal_progress": round(avg_goal_progress),
        "habit_consistency_7d": habit_consistency,
        "productivity_score": productivity,
        "life_balance": {
            "work": len(active_projects) * 10,
            "finance": 60,
            "learning": len([l for l in learning if l.get("status") == "in_progress"]) * 20,
            "health": habit_consistency,
            "goals": round(avg_goal_progress),
        },
    }


# ---------- Timeline / search ----------
@api.get("/timeline")
async def timeline(user=Depends(get_current_user), days: int = 30):
    since = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
    items = []
    tasks = await db.tasks.find(
        {"user_id": user["id"], "created_at": {"$gte": since}},
        {"title": 1, "created_at": 1, "priority": 1, "status": 1},
    ).to_list(200)
    for t in tasks:
        items.append({"type": "task", "title": t["title"], "ts": t.get("created_at"),
                      "meta": {"priority": t.get("priority"), "status": t.get("status")}})
    goals = await db.goals.find(
        {"user_id": user["id"], "created_at": {"$gte": since}},
        {"title": 1, "created_at": 1, "progress": 1},
    ).to_list(100)
    for g in goals:
        items.append({"type": "goal", "title": g["title"], "ts": g.get("created_at"),
                      "meta": {"progress": g.get("progress")}})
    txns = await db.txns.find(
        {"user_id": user["id"], "created_at": {"$gte": since}},
        {"kind": 1, "category": 1, "created_at": 1, "amount": 1},
    ).to_list(500)
    for t in txns:
        items.append({"type": "finance", "title": f"{t['kind']} — {t['category']}",
                      "ts": t.get("created_at"),
                      "meta": {"amount": t.get("amount"), "kind": t.get("kind")}})
    items.sort(key=lambda x: x.get("ts") or "", reverse=True)
    return {"items": items}


# ---------- Reports ----------
@api.get("/reports/{period}")
async def report(period: str, user=Depends(get_current_user)):
    """period in {daily, weekly, monthly, quarterly, half_yearly, yearly}"""
    days_map = {"daily": 1, "weekly": 7, "monthly": 30, "quarterly": 90,
                "half_yearly": 182, "yearly": 365}
    if period not in days_map:
        raise HTTPException(400, "Unknown period")
    since = (datetime.now(timezone.utc) - timedelta(days=days_map[period])).isoformat()
    uid = user["id"]
    tasks_done = await db.tasks.count_documents(
        {"user_id": uid, "status": "done", "created_at": {"$gte": since}})
    tasks_total = await db.tasks.count_documents(
        {"user_id": uid, "created_at": {"$gte": since}})
    txns = await db.txns.find(
        {"user_id": uid, "created_at": {"$gte": since}},
        {"kind": 1, "amount": 1},
    ).to_list(2000)
    inc = sum(t["amount"] for t in txns if t.get("kind") == "income")
    exp = sum(t["amount"] for t in txns if t.get("kind") == "expense")
    inv = sum(t["amount"] for t in txns if t.get("kind") == "investment")
    goals = await db.goals.find({"user_id": uid}).to_list(100)
    avg_progress = (sum(g.get("progress", 0) for g in goals) / len(goals)) if goals else 0
    return {
        "period": period,
        "tasks": {"done": tasks_done, "total": tasks_total,
                  "completion_rate": round(tasks_done / tasks_total * 100)
                  if tasks_total else 0},
        "finance": {"income": inc, "expense": exp, "invested": inv,
                    "net": inc - exp},
        "goals_avg_progress": round(avg_progress),
    }


# ---------- Admin ----------
@api.get("/admin/users")
async def admin_users(user=Depends(require_role("super_admin", "admin"))):
    users = await db.users.find({}).sort("created_at", -1).to_list(500)
    for u in users:
        u["id"] = str(u.pop("_id"))
        u.pop("password_hash", None)
    return users


@api.get("/admin/audit-logs")
async def admin_audit(user=Depends(require_role("super_admin", "admin")), limit: int = 200):
    logs = await db.audit_logs.find({}).sort("ts", -1).to_list(limit)
    for l in logs:
        l["id"] = str(l.pop("_id"))
    return logs


@api.get("/admin/health")
async def admin_health(user=Depends(require_role("super_admin", "admin"))):
    try:
        cpu = psutil.cpu_percent(interval=0.1)
        mem = psutil.virtual_memory().percent
        disk = psutil.disk_usage("/").percent
    except Exception:
        cpu = mem = disk = 0
    # counts
    users_n = await db.users.count_documents({})
    txns_n = await db.txns.count_documents({})
    tasks_n = await db.tasks.count_documents({})
    audit_n = await db.audit_logs.count_documents({})
    failed_logins = await db.audit_logs.count_documents({"action": "login", "status": "failed"})
    return {
        "system": {"cpu": cpu, "memory": mem, "disk": disk,
                   "python": platform.python_version(),
                   "platform": platform.system()},
        "db": {"connected": True, "users": users_n, "tasks": tasks_n,
               "txns": txns_n, "audit_logs": audit_n},
        "security": {"failed_logins": failed_logins},
        "ts": datetime.now(timezone.utc).isoformat(),
    }


@api.get("/health")
async def health():
    return {"status": "ok", "ts": datetime.now(timezone.utc).isoformat()}


# ---------- mount ----------
app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)
