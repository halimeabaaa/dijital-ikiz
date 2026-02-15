"""
API istek/cevap modelleri (Pydantic).
OpenAPI şeması ve tip güvenliği için.
"""
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


class TelemetryNow(BaseModel):
    timestamp: float
    turist_yogunluk: float
    titresim: float
    deniz_seviyesi: float


class Forecast(BaseModel):
    forecast_minutes: int = 15
    turist_yogunluk: float
    titresim: float
    deniz_seviyesi: float


class Sensor(BaseModel):
    id: str
    name: str
    type: str
    zone: str
    status: str
    last_value: str
    updated: bool = True


class Event(BaseModel):
    ts: float
    level: str  # info | warning | critical
    message: str
    payload: dict = Field(default_factory=dict)


class StatusResponse(BaseModel):
    now: Dict[str, Any]
    forecast: Dict[str, Any]
    risk: str
    zones: Dict[str, str]
    advice: List[str]
    scenario: Optional[str]
    sensors: List[Dict[str, Any]]
    events: List[Dict[str, Any]]

    class Config:
        json_schema_extra = {
            "example": {
                "risk": "normal",
                "scenario": None,
                "advice": ["Durum normal."],
            }
        }


class ScenarioResponse(BaseModel):
    ok: bool = True
    scenario: Optional[str] = None
    message: str
