"""
Sensör benzeri telemetri üretici.
Gerçek IoT yerine simüle değerler üretir; senaryo tetiklenince anomali eklenir.
"""
import math
import time
from typing import Dict, Any

from .config import THRESHOLDS, ZONE_NAMES

# Senaryo etkisi (enjekte edilen olay)
_active_scenario: Dict[str, Any] = {
    "type": None,  # "deprem" | "firtina" | "turist_akini" | None
    "start_time": None,
    "severity": 0.0,
    "duration_minutes": 15,
}

def set_scenario(scenario_type: str, severity: float = 1.0, duration_minutes: int = 15) -> None:
    global _active_scenario
    _active_scenario = {
        "type": scenario_type,
        "start_time": time.time(),
        "severity": min(1.0, max(0.0, severity)),
        "duration_minutes": duration_minutes,
    }

def clear_scenario() -> None:
    global _active_scenario
    _active_scenario = {"type": None, "start_time": None, "severity": 0.0, "duration_minutes": 15}

def get_active_scenario() -> Dict[str, Any]:
    return _active_scenario.copy()

def _base_turist() -> float:
    """Temel turist yoğunluğu % (hafif dalgalanma)."""
    t = time.time() * 0.1
    return 35 + 15 * math.sin(t) + 5 * math.sin(t * 2.3)

def _base_titresim() -> float:
    """Temel titreşim (g)."""
    t = time.time()
    return 0.005 + 0.003 * math.sin(t * 2)  # çok düşük

def _base_deniz() -> float:
    """Deniz seviyesi (m, referansa göre)."""
    t = time.time() * 0.05
    return 0.1 + 0.08 * math.sin(t)

def _scenario_modifier() -> tuple[float, float, float]:
    """
    Aktif senaryoya göre turist/titreşim/deniz çarpanları.
    Returns: (turist_scale, titresim_scale, deniz_scale)
    """
    global _active_scenario
    if not _active_scenario["type"]:
        return (1.0, 1.0, 1.0)
    elapsed = (time.time() - _active_scenario["start_time"]) / 60.0
    duration = _active_scenario["duration_minutes"]
    sev = _active_scenario["severity"]
    if elapsed >= duration:
        return (1.0, 1.0, 1.0)
    # Süre içinde decay (zamanla etki azalır)
    decay = 1.0 - (elapsed / duration) * 0.7
    effect = sev * decay
    st = _active_scenario["type"]
    if st == "deprem":
        return (1.0, 1.0 + effect * 15, 1.0)   # titreşim çok artar
    if st == "firtina":
        return (0.5, 1.0 + effect * 2, 1.0 + effect * 3)  # deniz yükselir, turist düşer
    if st == "turist_akini":
        return (1.0 + effect * 0.8, 1.0, 1.0)  # yoğunluk artar
    return (1.0, 1.0, 1.0)

def get_current_telemetry() -> Dict[str, Any]:
    """Anlık sensör değerleri (senaryo varsa etkilenir)."""
    t_mod, v_mod, s_mod = _scenario_modifier()
    turist = min(100, _base_turist() * t_mod)
    titresim = max(0, _base_titresim() * v_mod)
    deniz = max(0, _base_deniz() * s_mod)
    return {
        "timestamp": time.time(),
        "turist_yogunluk": round(turist, 1),
        "titresim": round(titresim, 5),
        "deniz_seviyesi": round(deniz, 3),
    }

def get_zone_values(telemetry: Dict[str, Any]) -> Dict[str, Dict[str, float]]:
    """
    Zone bazlı ham değerler (görselleştirme ve risk için).
    Temel_Sualti: deniz + titreşim
    Zemin_Giris, Balkon_Seyir: turist
    """
    t = telemetry["turist_yogunluk"]
    v = telemetry["titresim"]
    s = telemetry["deniz_seviyesi"]
    return {
        "Temel_Sualti": {"deniz_seviyesi": s, "titresim": v, "turist_yogunluk": 0},
        "Zemin_Giris": {"deniz_seviyesi": 0, "titresim": 0, "turist_yogunluk": t * 0.6},
        "Balkon_Seyir": {"deniz_seviyesi": 0, "titresim": 0, "turist_yogunluk": t * 1.0},
    }
