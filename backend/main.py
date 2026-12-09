"""Webhook backend for Messenger and Instagram auto-replies.
Run: uvicorn main:app --port 8000
"""
import hashlib, hmac, json, os, re, time
from collections import deque
from pathlib import Path
from typing import Literal
from uuid import uuid4

import httpx
from fastapi import BackgroundTasks, Depends, FastAPI, Header, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

ADMIN_KEY = os.environ["ADMIN_KEY"]
DASHBOARD_ORIGIN = os.environ["DASHBOARD_ORIGIN"]
CONFIG_FILE = Path(os.environ.get("CONFIG_FILE", "secrets.json"))
FIELDS = ("app_id", "app_secret", "verify_token", "page_id", "page_token", "ig_id", "graph_version")
NEEDED = {"messenger": {"pages_messaging", "pages_manage_metadata"},
          "instagram": {"instagram_basic", "instagram_manage_messages"}}

cfg = {k: os.environ.get(k.upper(), "") for k in FIELDS}
if CONFIG_FILE.exists():
    cfg.update(json.loads(CONFIG_FILE.read_text()))
events: deque = deque(maxlen=20)
RULES_FILE = Path(os.environ.get("RULES_FILE", "rules.json"))
rules: list[dict] = json.loads(RULES_FILE.read_text()) if RULES_FILE.exists() else []
last_inbound: dict[tuple[str, str], float] = {}
WINDOW = 24 * 3600  # Meta's standard reply window
COOLDOWN = 600  # seconds between replies to the same sender


class State(BaseModel):
    message: str = ""
    stopped: bool = True          # safe default: silent until the dashboard syncs
    messenger: bool = False
    instagram: bool = False
    everyone: bool = False
    allowed: list[str] = []
    until: float = 0
    back: bool = True
    back_message: str = ""


state = State()
last_reply: dict[str, float] = {}
app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=[DASHBOARD_ORIGIN],
                   allow_methods=["GET", "POST", "DELETE"], allow_headers=["content-type", "x-admin-key"])


def require_admin(x_admin_key: str = Header("")):
    if not hmac.compare_digest(x_admin_key.encode(), ADMIN_KEY.encode()):
        raise HTTPException(401, "wrong admin key")


admin = [Depends(require_admin)]


@app.post("/state", dependencies=admin)
def set_state(new: State):
    global state
    state = new
    return {"ok": True}


class Config(BaseModel):
    app_id: str = ""
    app_secret: str = ""
    verify_token: str = ""
    page_id: str = ""
    page_token: str = ""
    ig_id: str = ""
    graph_version: str = ""


@app.post("/config", dependencies=admin)
def set_config(new: Config):
    values = {k: v.strip() for k, v in new.model_dump().items() if v.strip()}  # blank keeps the old value
    if "graph_version" in values and not re.fullmatch(r"v\d+\.\d+", values["graph_version"]):
        raise HTTPException(422, "graph version must look like vNN.0")
    for k in ("app_id", "page_id", "ig_id"):
        if k in values and not values[k].isdigit():
            raise HTTPException(422, k + " must be digits only")
    cfg.update(values)
    fd = os.open(CONFIG_FILE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        json.dump(cfg, f)
    return get_config()


@app.get("/config", dependencies=admin)
def get_config():
    return {"set": {k: bool(cfg[k]) for k in FIELDS}}  # never returns the values


@app.get("/events", dependencies=admin)
def get_events():
    return {"events": list(events)}


async def graph(method: str, path: str, token: str, **params):
    if not cfg["graph_version"] or not token:
        raise HTTPException(400, "save the Graph version and tokens first")
    async with httpx.AsyncClient(timeout=10) as client:
        r = await client.request(method, f"https://graph.facebook.com/{cfg['graph_version']}/{path}",
                                 headers={"Authorization": f"Bearer {token}"}, params=params)
    if r.is_error:
        raise HTTPException(502, r.json().get("error", {}).get("message", "Meta rejected the request"))
    return r.json()


@app.post("/test/{channel}", dependencies=admin)
async def test_connection(channel: str):
    if channel == "messenger":
        me = await graph("GET", "me", cfg["page_token"], fields="id,name")
        return {"detail": f"Connected to Page: {me.get('name')} ({me.get('id')})"}
    if channel == "instagram" and cfg["ig_id"]:
        me = await graph("GET", cfg["ig_id"], cfg["page_token"], fields="username")
        return {"detail": f"Connected to Instagram: @{me.get('username')}"}
    raise HTTPException(400, "save the Instagram account ID first")


@app.post("/permissions/{channel}", dependencies=admin)
async def permissions(channel: str):
    if channel not in NEEDED:
        raise HTTPException(404)
    if not (cfg["app_id"] and cfg["app_secret"]):
        raise HTTPException(400, "save the App ID and App secret first")
    info = await graph("GET", "debug_token", f"{cfg['app_id']}|{cfg['app_secret']}",
                       input_token=cfg["page_token"])
    missing = NEEDED[channel] - set(info.get("data", {}).get("scopes", []))
    return {"detail": "Missing: " + ", ".join(sorted(missing)) if missing else "All required permissions granted."}


@app.post("/subscribe", dependencies=admin)
async def subscribe():
    if not cfg["page_id"]:
        raise HTTPException(400, "save the Page ID first")
    await graph("POST", f"{cfg['page_id']}/subscribed_apps", cfg["page_token"], subscribed_fields="messages")
    return {"detail": "Page subscribed to message events."}


class Rule(BaseModel):
    keyword: str = Field(min_length=1, max_length=80)
    reply: str = Field(min_length=1, max_length=640)
    channel: Literal["both", "messenger", "instagram"] = "both"


class Outgoing(BaseModel):
    recipient: str = Field(pattern=r"^\d+$")
    text: str = Field(min_length=1, max_length=640)


def save_rules():
    RULES_FILE.write_text(json.dumps(rules))


@app.get("/api/rules", dependencies=admin)
def list_rules():
    return {"rules": rules}


@app.post("/api/rules", dependencies=admin, status_code=201)
def add_rule(rule: Rule):
    if not rule.keyword.strip():
        raise HTTPException(422, "keyword cannot be blank")
    item = {"id": uuid4().hex[:8], **rule.model_dump(), "keyword": rule.keyword.strip()}
    rules.append(item)
    save_rules()
    return item


@app.delete("/api/rules/{rule_id}", dependencies=admin)
def delete_rule(rule_id: str):
    kept = [r for r in rules if r["id"] != rule_id]
    if len(kept) == len(rules):
        raise HTTPException(404, "no such rule")
    rules[:] = kept
    save_rules()
    return {"ok": True}


@app.get("/api/status", dependencies=admin)
def status():
    return {"stopped": state.stopped, "messenger": state.messenger, "instagram": state.instagram,
            "rules": len(rules), "configured": bool(cfg["page_token"] and cfg["app_secret"])}


@app.post("/api/messages/{channel}", dependencies=admin)
async def send_message(channel: Literal["messenger", "instagram"], out: Outgoing):
    if state.stopped:
        raise HTTPException(409, "bot is stopped or not synced")
    if time.time() - last_inbound.get((channel, out.recipient), 0) >= WINDOW:
        raise HTTPException(409, "this person has not messaged you in the last 24 hours")
    if not await send(out.recipient, out.text):
        raise HTTPException(502, "Meta did not accept the message; see the server log")
    return {"detail": "Sent."}


@app.get("/webhook")
def verify(request: Request):
    q = request.query_params
    if q.get("hub.mode") == "subscribe" and cfg["verify_token"] and q.get("hub.verify_token") == cfg["verify_token"]:
        return Response(q.get("hub.challenge", ""), media_type="text/plain")
    raise HTTPException(403)


def reply_for(channel: str, sender: str, incoming: str = "") -> str | None:
    if state.stopped or not getattr(state, channel):
        return None
    if not (state.everyone or sender in state.allowed):
        return None
    now = time.time()
    if now - last_reply.get(sender, 0) < COOLDOWN:
        return None
    words = incoming.lower()
    match = next((r["reply"] for r in rules if r["channel"] in ("both", channel)
                  and re.search(rf"(?<!\w){re.escape(r['keyword'].lower())}(?!\w)", words)), None)
    if match:
        text = match
    elif state.until and now >= state.until:
        text = state.back_message if state.back else None
    else:
        text = state.message
    if text:
        last_reply[sender] = now
    return text or None


async def send(recipient: str, text: str) -> bool:
    async with httpx.AsyncClient(timeout=10) as client:
        r = await client.post(
            f"https://graph.facebook.com/{cfg['graph_version']}/me/messages",
            headers={"Authorization": f"Bearer {cfg['page_token']}"},
            json={"recipient": {"id": recipient}, "messaging_type": "RESPONSE",
                  "message": {"text": text}},
        )
    if r.is_error:
        print("send failed:", r.status_code, r.text)
    return not r.is_error


@app.post("/webhook")
async def receive(request: Request, tasks: BackgroundTasks):
    body = await request.body()
    if not cfg["app_secret"]:
        raise HTTPException(403)
    expected = "sha256=" + hmac.new(cfg["app_secret"].encode(), body, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected.encode(), request.headers.get("x-hub-signature-256", "").encode()):
        raise HTTPException(403)
    data = json.loads(body)
    channel = {"page": "messenger", "instagram": "instagram"}.get(data.get("object"))
    if channel:
        for entry in data.get("entry", []):
            for event in entry.get("messaging", []):
                msg = event.get("message")
                if not msg or msg.get("is_echo"):  # ignore our own messages
                    continue
                sender = event["sender"]["id"]
                print(channel, "message from sender ID", sender)
                last_inbound[(channel, sender)] = time.time()
                text = reply_for(channel, sender, msg.get("text", ""))
                events.appendleft({"channel": channel, "sender": sender, "time": int(time.time()),
                                   "replied": bool(text)})
                if text:
                    tasks.add_task(send, sender, text)
    return {"ok": True}
