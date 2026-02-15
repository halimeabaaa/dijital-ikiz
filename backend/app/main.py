"""
Kız Kulesi Dijital İkiz - API.
REST: /api/status, /api/scenario. WebSocket: /ws/status (canlı akış).
"""
import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional

from dotenv import load_dotenv
load_dotenv()

from .telemetry import get_current_telemetry, set_scenario, clear_scenario, get_active_scenario
from .forecast import get_forecast
from .risk import get_risk_and_advice
from .events import get_recent_events, event_scenario_started, event_scenario_cleared, event_risk_changed
from .sensors import get_sensors
from .schemas import StatusResponse, ScenarioResponse

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("dijitalikiz")

_last_risk: Optional[str] = None


def _build_status_payload():
    global _last_risk
    now = get_current_telemetry()
    forecast = get_forecast()
    risk_advice = get_risk_and_advice(now)
    scenario = get_active_scenario()
    current_risk = risk_advice["risk"]
    if _last_risk is not None and current_risk != _last_risk:
        event_risk_changed(_last_risk, current_risk)
    _last_risk = current_risk
    return {
        "now": now,
        "forecast": forecast,
        "risk": current_risk,
        "zones": risk_advice["zones"],
        "advice": risk_advice["advice"],
        "scenario": scenario["type"],
        "sensors": get_sensors(now),
        "events": get_recent_events(),
    }


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Dijital İkiz API başlatıldı")
    yield
    logger.info("Dijital İkiz API kapatılıyor")


app = FastAPI(
    title="Kız Kulesi Dijital İkiz API",
    description="Anlık durum, 15 dk tahmin, risk bölgeleri, karar destek. REST + WebSocket.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ScenarioRequest(BaseModel):
    type: str
    severity: Optional[float] = 1.0
    duration_minutes: Optional[int] = 15


@app.get("/api/status", response_model=StatusResponse)
def api_status():
    """Tek JSON: anlık, tahmin, risk, zone'lar, öneriler, sensörler, olaylar."""
    return _build_status_payload()


@app.websocket("/ws/status")
async def ws_status(websocket: WebSocket):
    """Canlı durum akışı: her 1 saniyede bir status JSON gönderilir. Bağlantı koparsa yeniden bağlan."""
    await websocket.accept()
    logger.info("WebSocket /ws/status bağlandı")
    try:
        while True:
            payload = _build_status_payload()
            await websocket.send_json(payload)
            await asyncio.sleep(1.0)
    except WebSocketDisconnect:
        logger.info("WebSocket /ws/status ayrıldı")
    except Exception as e:
        logger.exception("WebSocket hatası: %s", e)


@app.post("/api/scenario", response_model=ScenarioResponse)
def api_scenario(req: ScenarioRequest):
    """Senaryo tetikle: 'olay oldu varsay'."""
    if req.type not in ("deprem", "firtina", "turist_akini"):
        raise HTTPException(400, "type: deprem | firtina | turist_akini olmalı")
    set_scenario(req.type, req.severity or 1.0, req.duration_minutes or 15)
    event_scenario_started(req.type)
    logger.info("Senaryo tetiklendi: %s", req.type)
    return ScenarioResponse(scenario=req.type, message=f"Senaryo aktif: {req.type}")


@app.post("/api/scenario/clear", response_model=ScenarioResponse)
def api_scenario_clear():
    """Aktif senaryoyu kapat."""
    clear_scenario()
    event_scenario_cleared()
    logger.info("Senaryo kapatıldı")
    return ScenarioResponse(message="Senaryo temizlendi")


@app.get("/health")
def health():
    return {"status": "ok", "service": "dijitalikiz-api"}
