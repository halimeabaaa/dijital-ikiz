"""
Bağlı sensör listesi (simülasyon).
Her sensör tek bir veri kaynağına bağlı: 1 → turist, 2 → fırtına/deniz, 3 → deprem/titreşim.
Gerçek sistemde her biri ayrı IoT cihazı olarak gelir.
"""
from typing import List, Dict, Any

def get_sensors(telemetry: dict) -> List[Dict[str, Any]]:
    """Operasyon merkezinde gösterilecek sensör listesi. Her sensör farklı fiziksel kaynak."""
    t = telemetry or {}
    return [
        {
            "id": "SENSOR_01",
            "name": "Turist yoğunluğu (Sensör 1)",
            "type": "sayac",
            "zone": "Zemin_Giris",
            "metric": "turist_yogunluk",
            "status": "online",
            "last_value": f"%{t.get('turist_yogunluk', 0):.0f}",
            "unit": "%",
            "updated": True,
        },
        {
            "id": "SENSOR_02",
            "name": "Deniz seviyesi / Fırtına (Sensör 2)",
            "type": "seviye",
            "zone": "Temel_Sualti",
            "metric": "deniz_seviyesi",
            "status": "online",
            "last_value": f"{t.get('deniz_seviyesi', 0):.2f} m",
            "unit": "m",
            "updated": True,
        },
        {
            "id": "SENSOR_03",
            "name": "Titreşim / Deprem (Sensör 3)",
            "type": "ivmeölçer",
            "zone": "Temel_Sualti",
            "metric": "titresim",
            "status": "online",
            "last_value": f"{t.get('titresim', 0):.4f} g",
            "unit": "g",
            "updated": True,
        },
    ]
