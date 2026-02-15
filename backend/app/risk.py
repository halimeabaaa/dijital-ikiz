"""
Risk sınıflama: eşiklere göre normal / yüksek / kritik.
Zone bazlı risk + genel risk + karar destek önerileri.
"""
from typing import Dict, Any, List, Optional

from .config import RiskLevel, THRESHOLDS, ZONE_NAMES, DENIZ_ZONE
from .telemetry import get_zone_values, get_current_telemetry, get_active_scenario

def _score_to_risk(score: float) -> str:
    if score <= 0.33:
        return RiskLevel.NORMAL
    if score <= 0.66:
        return RiskLevel.HIGH
    return RiskLevel.CRITICAL

def _compute_metric_risk(name: str, value: float) -> float:
    """0..1 arası risk skoru."""
    if name not in THRESHOLDS:
        return 0.0
    low = THRESHOLDS[name]["normal_max"]
    mid = THRESHOLDS[name]["high_max"]
    high = mid * 1.2
    if value <= low:
        return 0.0
    if value <= mid:
        return (value - low) / (mid - low) * 0.33
    return min(1.0, 0.33 + (value - mid) / (high - mid) * 0.67)

def compute_zone_risk(
    zone_name: str,
    zone_data: Dict[str, float],
    scenario_type: Optional[str],
) -> str:
    """
    Zone riski: senaryoya göre hangi metrik ağırlıklı?
    - Deprem → Temel_Sualti titreşim ağırlıklı (kule altı kırmızı/turuncu).
    - Fırtına → Deniz seviyesi ağırlıklı (deniz yüzeyi renk değiştirir).
    - Turist akını → Zemin_Giris / Balkon_Seyir yoğunluk ağırlıklı (giriş renk değiştirir).
    """
    if zone_name == "Temel_Sualti":
        r_deniz = _compute_metric_risk("deniz_seviyesi", zone_data.get("deniz_seviyesi", 0))
        r_titr = _compute_metric_risk("titresim", zone_data.get("titresim", 0))
        if scenario_type == "deprem":
            score = 0.2 * r_deniz + 0.8 * r_titr  # Depremde kule altı = titreşim
        elif scenario_type == "firtina":
            score = 0.8 * r_deniz + 0.2 * r_titr  # Fırtınada = deniz seviyesi
        else:
            score = (r_deniz + r_titr) / 2
        return _score_to_risk(score)
    if zone_name == "Deniz":
        # Sadece deniz seviyesi (fırtınada deniz yüzeyi renk değiştirir)
        score = _compute_metric_risk("deniz_seviyesi", zone_data.get("deniz_seviyesi", 0))
        return _score_to_risk(score)
    # Zemin_Giris, Balkon_Seyir: turist yoğunluğu (giriş/balkon)
    score = _compute_metric_risk("turist_yogunluk", zone_data.get("turist_yogunluk", 0))
    return _score_to_risk(score)

def get_risk_and_advice(telemetry: Dict[str, Any]) -> Dict[str, Any]:
    """Genel risk, zone riskleri ve öneri listesi."""
    zones_data = get_zone_values(telemetry)
    scenario = get_active_scenario()
    scenario_type = scenario.get("type")
    # Deniz için ham veri: telemetriden deniz seviyesi (Temel_Sualti verisi kullanılabilir)
    deniz_data = zones_data["Temel_Sualti"].copy()
    zones: Dict[str, str] = {}
    for z in ZONE_NAMES:
        zones[z] = compute_zone_risk(z, zones_data[z], scenario_type)
    zones[DENIZ_ZONE] = compute_zone_risk(DENIZ_ZONE, deniz_data, scenario_type)
    # Genel risk: en kötü zone (Deniz dahil)
    risk_order = [RiskLevel.CRITICAL, RiskLevel.HIGH, RiskLevel.NORMAL]
    overall = RiskLevel.NORMAL
    for r in risk_order:
        if r in zones.values():
            overall = r
            break
    advice: List[str] = []
    if scenario["type"] == "deprem":
        advice.append("Deprem senaryosu aktif: yapısal titreşim yüksek.")
        advice.append("Ziyaretçi girişini durdurun; tahliye prosedürünü başlatın.")
        if overall == RiskLevel.CRITICAL:
            advice.append("Acil: Tüm bölgeleri boşaltın ve güvenli toplanma alanına yönlendirin.")
    elif scenario["type"] == "firtina":
        advice.append("Fırtına senaryosu: deniz seviyesi ve dalga riski arttı.")
        advice.append("Dış alanları (balkon/seyir) kısıtlayın; turistleri içeri alın.")
        if zones.get(DENIZ_ZONE) in (RiskLevel.HIGH, RiskLevel.CRITICAL):
            advice.append("Deniz yüzeyi riski: tekne seferlerini durdurun, kıyı erişimini kısıtlayın.")
        if overall == RiskLevel.HIGH:
            advice.append("Girişi sınırlayın; tekne seferlerini askıya alın.")
    elif scenario["type"] == "turist_akini":
        advice.append("Turist akını senaryosu: yoğunluk yüksek.")
        advice.append("Girişe kuyruk/kapasite sınırı koyun; zaman dilimli bilet önerin.")
        if overall == RiskLevel.CRITICAL:
            advice.append("Geçici giriş durdurun; yönlendirme ile dağıtın.")
    else:
        if overall == RiskLevel.NORMAL:
            advice.append("Durum normal. Rutin izleme yeterli.")
        elif overall == RiskLevel.HIGH:
            advice.append("Risk yükseldi: ilgili bölgelerde önlemleri artırın.")
            if zones.get("Zemin_Giris") == RiskLevel.HIGH or zones.get("Balkon_Seyir") == RiskLevel.HIGH:
                advice.append("Giriş ve balkon kapasitesini sınırlayın.")
            if zones.get("Temel_Sualti") == RiskLevel.HIGH:
                advice.append("Deniz/titreşim: tekne yanaşmalarını kontrol edin.")
        else:
            advice.append("Kritik risk: acil müdahale protokolünü devreye alın.")
    return {
        "risk": overall.value,
        "zones": zones,
        "advice": advice,
    }
