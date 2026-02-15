# Kız Kulesi Dijital İkiz — Ne Yapıyoruz, Neyi Hedefliyoruz?

Bu dokümanda projenin amacı, hedefi ve yazdığımız kodların tam olarak ne işe yaradığı adım adım anlatılıyor.

---

## 1. Projede Tam Olarak Ne Yapıyorsun?

**Kısaca:** Kız Kulesi’nin tarayıcıda açılan bir **dijital ikizini** kuruyorsun. Bu ikiz:

- **Anlık durumu** gösteriyor (sensörlerden geliyormuş gibi: turist yoğunluğu, titreşim, deniz seviyesi),
- **15–30 dakika sonrası** için kısa vadeli **tahmin** üretiyor,
- **Senaryo simülasyonu** yapıyor (deprem / fırtına / turist akını “oldu varsay”),
- Bu verilerden **risk seviyesi** çıkarıp 3D modelde **bölgesel renklerle** (yeşil / turuncu / kırmızı) gösteriyor,
- Son olarak **karar destek önerisi** veriyor (giriş kısıtla, yönlendir, tahliye vb.).

Yani sen “depremi önceden bilmek” değil, **“olaylar/anomaliler olduğunda dijital ikiz + tahmin + senaryo ile erken uyarı ve doğru aksiyon önerisi sunmak”** hedefliyorsun.

---

## 2. Neyi Hedefliyorsun? (Hedef Özeti)

| Hedef | Açıklama |
|-------|----------|
| **Dijital ikiz** | Kulenin 3D modeli tarayıcıda; bölgelere göre risk rengi değişiyor. |
| **Anlık durum** | Sensör benzeri veriler (simülasyon) sürekli akıyor. |
| **Tahmin** | “Mevcut gidişat böyle giderse 15 dk sonra T/V/S ne olur?” sorusuna cevap. |
| **Simülasyon** | “Şimdi deprem/fırtına/turist akını **oldu varsay** → sistem nasıl tepki verir, 15 dk sonra ne durumda olur?” |
| **Risk + öneri** | Risk seviyesi (normal / yüksek / kritik) ve “ne yapmalı?” önerileri. |

Butona bastığında sistem **“15 dk sonra deprem olacak” demiyor**. Buton = **“deprem oldu varsay”** → sistem hemen alarm verir ve “15 dk sonra etkisi şu seviyeye iner / kalır” diye öngörü üretir.

---

## 3. Mimari: Veri Nereden Nereye Gidiyor?

```
[Simüle sensör verisi] → [Backend: analiz + tahmin + risk] → [Tek JSON] → [Frontend: 3D + grafik + öneri]
```

- **Backend** tek bir şey üretiyor: bir **JSON** (`now`, `forecast`, `risk`, `zones`, `advice`).
- **Frontend** bu JSON’u alıyor; 3D modeli zone isimleriyle eşleştirip renklendiriyor, panelde grafik ve önerileri gösteriyor.

---

## 4. Backend (Python + FastAPI) — Kodlar Ne İşe Yarıyor?

### 4.1 `app/main.py` — API giriş noktası

- **Ne yapıyor:** HTTP isteklerini kabul ediyor, diğer modülleri çağırıp tek JSON cevabı dönüyor.
- **`GET /api/status`:** Her çağrıda:
  - `get_current_telemetry()` → anlık sensör değerleri,
  - `get_forecast()` → 15 dk sonrası tahmin,
  - `get_risk_and_advice(now)` → risk + zone riskleri + öneri listesi,
  - `get_active_scenario()` → şu an hangi senaryo aktif (varsa).
  - Hepsi tek JSON’da birleştirilip döndürülüyor.
- **`POST /api/scenario`:** Gönderilen `type` (deprem / firtina / turist_akini) ile “olay oldu varsay” diyor; bir sonraki telemetri ve tahmin bu senaryoya göre şekilleniyor.
- **`POST /api/scenario/clear`:** Aktif senaryoyu kapatıyor.

Yani **tüm mantık backend’de;** frontend sadece bu API’yi çağırıp sonucu göstermekle yükümlü.

---

### 4.2 `app/telemetry.py` — Sensör benzeri veri üretici

- **Ne yapıyor:** Gerçek IoT sensörü yok; **simülasyon** ile sürekli değişen sayılar üretiyor.
- **Nasıl yapıyor:**
  - `_base_turist()`, `_base_titresim()`, `_base_deniz()` gibi fonksiyonlarla sinüs/dalga benzeri “anlık” değerler hesaplanıyor.
  - **Senaryo aktifse** (`set_scenario` ile açılmışsa): deprem → titreşim çok artar, fırtına → deniz seviyesi + hafif titreşim artar, turist akını → turist yoğunluğu artar. Zamanla etki azalıyor (decay).
  - `get_current_telemetry()` bu birleşik değerleri döndürüyor.
  - `get_zone_values(telemetry)` ile her zone’a hangi metrik atanacak belirleniyor: **Temel_Sualti** → deniz + titreşim, **Zemin_Giris** / **Balkon_Seyir** → turist.

Yani **akan veri** burada üretiliyor; senaryo butonu da bu veriyi “anomali” ile bozuyor.

---

### 4.3 `app/forecast.py` — 15 dakika sonrası tahmin

- **Ne yapıyor:** “Mevcut gidişat böyle giderse 15 dk sonra turist yoğunluğu / titreşim / deniz seviyesi ne olur?” sorusuna cevap veriyor.
- **Nasıl yapıyor:**
  - Son alınan telemetri değerleri bir **geçmiş listesinde** tutuluyor.
  - **Senaryo yoksa:** Son birkaç noktanın ortalaması + hafif trend ile 15 dk sonrası kestiriliyor (basit istatistik).
  - **Senaryo varsa:** Senaryonun “zamanla azalan etkisi” hesaba katılarak, “15 dk sonra etki şu seviyede olur” şeklinde tahmin yapılıyor (depremde titreşim düşer, fırtınada deniz iner vb.).

Yani **tahmin** hem normal akışta hem de “olay oldu varsay” senaryosunda 15 dk sonrası için kullanılıyor.

---

### 4.4 `app/risk.py` — Risk seviyesi ve öneriler

- **Ne yapıyor:** Anlık (ve zone’a göre) değerleri **eşiklerle** karşılaştırıp risk seviyesi (normal / yüksek / kritik) ve **karar destek önerileri** üretiyor.
- **Nasıl yapıyor:**
  - `config.py`’deki eşikler kullanılıyor (örn. turist %60’ı geçince yüksek, titreşim 0.05’i geçince kritik).
  - **Temel_Sualti** için deniz seviyesi + titreşim birlikte değerlendiriliyor; **Zemin_Giris** ve **Balkon_Seyir** için turist yoğunluğu.
  - Genel risk = zone’lar arasında en kötü olan.
  - **Öneri listesi:** Hem genel risk hem aktif senaryoya göre metin önerileri (giriş kısıtla, tahliye, balkon kapat vb.) üretiliyor.

Yani **renklerin ve paneldeki “ne yapmalı?” metinlerinin kaynağı** bu modül.

---

### 4.5 `app/config.py` — Sabitler ve eşikler

- Zone isimleri (Blender’daki mesh isimleriyle birebir: Temel_Sualti, Zemin_Giris, Balkon_Seyir).
- Risk seviyeleri ve renk hex kodları (backend’de referans; asıl renk frontend’de).
- Turist / titreşim / deniz seviyesi için “normal” ve “yüksek” eşik değerleri.

---

## 5. Frontend (React + Three.js) — Kodlar Ne İşe Yarıyor?

### 5.1 `src/App.jsx` — Ana sayfa ve veri akışı

- **Ne yapıyor:** Uygulamanın iskeleti; backend’den veriyi alıp state’e yazıyor, 3D sahne ve panelleri besliyor.
- **Nasıl yapıyor:**
  - Sayfa açılınca `fetch(MODEL_URL, { method: 'HEAD' })` ile `kiz_kulesi.glb` var mı diye bakıyor; varsa `hasModel = true` → gerçek model, yoksa placeholder kule kullanılıyor.
  - **Polling:** `fetchStatus()` her 1 saniyede bir `/api/status` çağırıyor; gelen JSON `status` state’ine yazılıyor.
  - Senaryo butonları `triggerScenario(type)` / `clearScenario()` ile API’ye POST atıyor, ardından hemen bir `poll()` ile güncel durum alınıyor.
  - Header’da genel risk rozeti, aktif senaryo varsa “Senaryo: deprem” + Kapat butonu.
  - Sidebar’da: grafik paneli, zone listesi, öneri listesi, senaryo butonları.

Yani **tüm sayfa ve veri döngüsü** burada yönetiliyor.

---

### 5.2 `src/TowerScene.jsx` — 3D kule ve zone renkleri

- **Ne yapıyor:** Tarayıcıda 3D sahneyi çiziyor; kulenin zone’larını API’den gelen risk seviyesine göre **yeşil / turuncu / kırmızı** yapıyor.
- **Nasıl yapıyor:**
  - **Gerçek model varsa:** `useGLTF(MODEL_URL)` ile GLB yükleniyor. Sahne içinde `scene.traverse()` ile tüm mesh’lere bakılıyor; ismi `Temel_Sualti`, `Zemin_Giris`, `Balkon_Seyir` olan mesh’ler bulunuyor. Her biri için material kopyalanıp `zones[zoneName]` (normal / yuksek / kritik) değerine göre `RISK_COLORS` ile renk atanıyor. Her frame’de hafif dönüş animasyonu var.
  - **Model yoksa:** `FallbackTower` ile üç silindirden oluşan basit bir kule çiziliyor; yine aynı zone risk renkleri uygulanıyor.

Yani **dijital ikizin “ısı haritası” görünümü** burada, zone isimleriyle eşleştirilerek yapılıyor.

---

### 5.3 `src/ChartsPanel.jsx` — Anlık ve 15 dk tahmin grafikleri

- **Ne yapıyor:** Turist yoğunluğu, titreşim ve deniz seviyesi için “Şimdi” ve “15 dk sonra” değerlerini çizgi grafikle gösteriyor.
- **Nasıl yapıyor:** Chart.js kullanılıyor. `status.now` ve `status.forecast`’ten alınan değerler iki noktalı (şimdi / 15 dk sonra) grafiklere veriliyor. Böylece hem anlık durum hem tahmin tek bakışta görülüyor.

---

### 5.4 `src/api.js` — Backend çağrıları

- `fetchStatus()` → `GET /api/status`
- `triggerScenario(type, severity, durationMinutes)` → `POST /api/scenario`
- `clearScenario()` → `POST /api/scenario/clear`

Frontend’in backend ile konuşması sadece bu üç fonksiyon üzerinden.

---

### 5.5 `src/constants.js` — Sabitler

- Zone isimleri (Blender mesh isimleriyle aynı).
- Risk renkleri (hex): normal = yeşil, yuksek = turuncu, kritik = kırmızı.
- Model dosya yolu: `/kiz_kulesi.glb` (public’e koyduğun dosya).

---

## 6. Tahmin ve Simülasyon Nasıl Birlikte Çalışıyor? (Özet)

| | Tahmin (forecast) | Simülasyon (what-if) |
|--|-------------------|----------------------|
| **Soru** | Mevcut gidişat böyle giderse 15 dk sonra ne olur? | Şimdi deprem/fırtına/turist akını olursa sistem nasıl tepki verir, 15 dk sonra ne durumda olur? |
| **Tetikleyen** | Hiçbir şey; sürekli çalışıyor. | Sen “Deprem” / “Fırtına” / “Turist akını” butonuna basıyorsun. |
| **Backend’de** | Geçmiş telemetri + trend ile 15 dk sonrası kestiriliyor. | `set_scenario(type)` ile telemetri “anomali” ile bozuluyor; tahmin de bu bozulmuş gidişata göre 15 dk sonrasını hesaplıyor. |
| **Ekranda** | Grafikte “15 dk sonra” sütunu, zone renkleri. | Aynı grafik ve renkler, ama değerler senaryoya göre değişmiş oluyor; öneri listesi “tahliye”, “giriş kısıtla” vb. ile güncelleniyor. |

Yani: **Tahmin** = “ileride ne olur?”; **Simülasyon** = “şu olay olsaydı ne olurdu / ne yapmalıyız?”. İkisi de aynı pipeline’da; senaryo açıldığında veri ve tahmin ona göre şekilleniyor.

---

## 7. Kısa Özet: Tüm Olan Biten

1. **Backend** sürekli “anlık” T/V/S üretiyor (telemetri); senaryo açıksa bu değerler anomali ile değişiyor.
2. **Backend** aynı veriden 15 dk sonrası tahmin ve zone bazlı risk + öneri listesi üretiyor.
3. **Frontend** her saniye `/api/status` ile bu tek JSON’u alıyor.
4. **Frontend** 3D modelde zone isimlerini eşleştirip risk rengini (yeşil/turuncu/kırmızı) uyguluyor.
5. **Frontend** panelde anlık/tahmin grafiklerini, zone listesini ve önerileri gösteriyor.
6. **Senaryo butonları** backend’e “bu olayı şimdi oldu varsay” diyor; bir sonraki saniyeden itibaren veri ve tahmin bu senaryoya göre akıyor.

Bu akışın tamamı, **erken uyarı ve doğru aksiyon önerisi** vermek için tasarlandı; “depremi önceden bilmek” değil, “olay olduğunda ne yapacağını göstermek” hedefleniyor.
