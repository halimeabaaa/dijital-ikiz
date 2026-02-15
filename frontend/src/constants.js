// Zone isimleri Blender mesh isimleriyle birebir olmalı
export const ZONE_NAMES = ['Temel_Sualti', 'Zemin_Giris', 'Balkon_Seyir'];
// Deniz = 3D sahnede ayrı çizilen deniz yüzeyi (fırtına / deniz seviyesi)
export const DENIZ_ZONE = 'Deniz';

export const RISK_COLORS = {
  normal: 0x22c55e,   // yeşil
  yuksek: 0xf97316,   // turuncu
  kritik: 0xef4444,   // kırmızı
};

// Uzman paneli: bölge → hangi olay / metrik ile renklenir
export const ZONE_LABELS = {
  Temel_Sualti: 'Kule altı (Deprem / Titreşim)',
  Zemin_Giris: 'Giriş (Turist yoğunluğu)',
  Balkon_Seyir: 'Balkon (Turist yoğunluğu)',
  Deniz: 'Deniz (Fırtına / Seviye)',
};

// Model dosyası: public klasörüne koyacağınız GLB
export const MODEL_URL = '/kiz_kulesi.glb';
// İnsan / kalabalık modeli (Blender’da yapıp public’e koyun; yoksa placeholder kullanılır)
export const CROWD_MODEL_URL = '/crowd.glb';