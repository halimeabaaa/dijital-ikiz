"""
Kısa vadeli tahmin: mevcut gidişata göre 15 dk sonra T/V/S.
Basit istatistik: trend + exponential smoothing benzeri.
"""
import time
from typing import Dict, Any

from .telemetry import get_current_telemetry, get_active_scenario

# Son N örnek (basit geçmiş)
_history: list = []
_history_max = 60  # ~1 dk bir örnek varsay

def _update_history() -> None:
    global _history
    point = get_current_telemetry()
    _history.append(point)
    if len(_history) > _history_max:
        _history.pop(0)

def get_forecast() -> Dict[str, Any]:
    """
    15 dk sonrası için tahmin.
    Senaryo aktifse: senaryo decay'ine göre 15 dk sonra değerleri kestir.
    """
    _update_history()
    now = get_current_telemetry()
    scenario = get_active_scenario()

    if scenario["type"]:
        elapsed = (time.time() - scenario["start_time"]) / 60.0
        in_15 = elapsed + 15
        duration = scenario["duration_minutes"]
        sev = scenario["severity"]
        # 15 dk sonra senaryo etkisi azalmış olacak
        decay_15 = max(0, 1.0 - (in_15 / (duration + 10)))
        effect_15 = sev * decay_15
        if scenario["type"] == "deprem":
            forecast_titresim = now["titresim"] * (0.2 + 0.8 * (1 - effect_15))
            forecast_turist = min(100, now["turist_yogunluk"] * 0.9)
            forecast_deniz = now["deniz_seviyesi"]
        elif scenario["type"] == "firtina":
            forecast_deniz = now["deniz_seviyesi"] * (0.3 + 0.7 * (1 - effect_15))
            forecast_titresim = now["titresim"] * (1 - effect_15 * 0.5)
            forecast_turist = min(100, now["turist_yogunluk"] + 10 * (1 - effect_15))
        elif scenario["type"] == "turist_akini":
            forecast_turist = now["turist_yogunluk"] * (0.7 + 0.3 * (1 - effect_15))
            forecast_titresim = now["titresim"]
            forecast_deniz = now["deniz_seviyesi"]
        else:
            forecast_turist, forecast_titresim, forecast_deniz = now["turist_yogunluk"], now["titresim"], now["deniz_seviyesi"]
    else:
        # Trend: son birkaç noktanın ortalaması + hafif drift
        if len(_history) >= 3:
            recent = _history[-5:]
            avg_t = sum(p["turist_yogunluk"] for p in recent) / len(recent)
            avg_v = sum(p["titresim"] for p in recent) / len(recent)
            avg_s = sum(p["deniz_seviyesi"] for p in recent) / len(recent)
            forecast_turist = min(100, avg_t + 2)
            forecast_titresim = max(0, avg_v)
            forecast_deniz = max(0, avg_s + 0.01)
        else:
            forecast_turist = now["turist_yogunluk"]
            forecast_titresim = now["titresim"]
            forecast_deniz = now["deniz_seviyesi"]

    return {
        "forecast_minutes": 15,
        "turist_yogunluk": round(forecast_turist, 1),
        "titresim": round(forecast_titresim, 5),
        "deniz_seviyesi": round(forecast_deniz, 3),
    }
