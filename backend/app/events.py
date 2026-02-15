"""
Olay / uyarı günlüğü: senaryo tetikleme, risk değişimi.
Son N olay API ile döndürülür (operasyon merkezi için).
"""
import time
from typing import List, Dict, Any

_events: List[Dict[str, Any]] = []
_MAX_EVENTS = 20

def _push(level: str, message: str, payload: Dict[str, Any] = None) -> None:
    global _events
    _events.append({
        "ts": round(time.time(), 1),
        "level": level,  # "info" | "warning" | "critical"
        "message": message,
        "payload": payload or {},
    })
    if len(_events) > _MAX_EVENTS:
        _events.pop(0)

def event_scenario_started(scenario_type: str) -> None:
    _push("warning", f"Senaryo tetiklendi: {scenario_type}", {"scenario": scenario_type})

def event_scenario_cleared() -> None:
    _push("info", "Senaryo kapatıldı, normal moda dönüldü.")

def event_risk_changed(prev: str, new: str) -> None:
    if new in ("yuksek", "kritik") and new != prev:
        _push("critical" if new == "kritik" else "warning", f"Risk seviyesi değişti: {prev} → {new}", {"risk": new})

def get_recent_events() -> List[Dict[str, Any]]:
    return list(reversed(_events[-15:]))  # son 15, yeniden eskiye
