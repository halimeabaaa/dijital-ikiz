# Eşikler ve sabitler
from enum import Enum
from typing import Dict

# Zone isimleri (Blender mesh isimleriyle birebir)
ZONE_NAMES = ["Temel_Sualti", "Zemin_Giris", "Balkon_Seyir"]
# Deniz = 3D sahnede ayrı çizilen deniz yüzeyi (fırtına / deniz seviyesi)
DENIZ_ZONE = "Deniz"

class RiskLevel(str, Enum):
    NORMAL = "normal"
    HIGH = "yuksek"
    CRITICAL = "kritik"

# Risk renkleri (frontend ile eşleşmeli)
RISK_COLORS: Dict[str, str] = {
    RiskLevel.NORMAL: "#22c55e",   # yeşil
    RiskLevel.HIGH: "#f97316",     # turuncu
    RiskLevel.CRITICAL: "#ef4444", # kırmızı
}

# Eşikler (örnek değerler, gerçek sensörlere göre ayarlanır)
THRESHOLDS = {
    "turist_yogunluk": {"normal_max": 60, "high_max": 85},      # %
    "titresim": {"normal_max": 0.02, "high_max": 0.05},         # g
    "deniz_seviyesi": {"normal_max": 0.3, "high_max": 0.6},     # m (referansa göre)
}

# Tahmin penceresi (dakika)
FORECAST_MINUTES = 15
