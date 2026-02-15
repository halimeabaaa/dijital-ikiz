# Gerçek Hayatta Nasıl Çalışır? Deprem, Algılama ve Geçmiş Veri

Bu dokümanda üç şey netleştiriliyor:
1. Deprem gibi **anlık** bir olayda "şimdi" ve "15 dk sonra" ne anlama geliyor — nasıl algılayıp analiz ederiz?
2. Gerçek hayatta IoT + dijital ikiz nasıl düşünülmeli?
3. Geçmiş telemetri **şu an** nerede tutuluyor, gerçek sistemde nerede tutulmalı?

---

## 1. Deprem Anlık — Biz Ne Biliyoruz, Ne Bilmiyoruz?

### Depremi önceden bilmiyoruz

- Deprem **birkaç saniye** içinde olur; önceden “15 dk sonra deprem olacak” diye **tahmin etmiyoruz**.
- Bu projenin hedefi de **depremi önceden bilmek değil**.

### Ne yapıyoruz o zaman?

- **Olay olduktan sonra:**  
  - **Şimdi:** Sensörler (titresim, deniz seviyesi, vb.) anlık değer gönderir → dijital ikiz **o anki** durumu gösterir (kırmızı alarm, hangi bölge kritik).  
  - **15 dk sonra:** “Olay **zaten oldu**; bir sonraki 15 dakikada sistem nasıl evrilir?” sorusuna cevap veririz.

Yani “15 dk sonra” **depremin geleceğini** değil, **deprem (veya fırtına vb.) olduktan sonraki süreci** kasteder.

---

## 2. “Şimdi” ve “15 Dakika Sonra” Ne Anlama Geliyor?

### Şimdi = Anlık algılama (gerçek hayatta IoT)

- Kulenin üzerinde / etrafında **gerçek sensörler** olur:
  - Titreşim (ivmeölçer),
  - Deniz seviyesi,
  - İsteğe göre: insan sayacı, yapısal sağlık.
- Bu sensörler sürekli veri gönderir (5G/6G veya sabit ağ).
- **Deprem olunca:** Birkaç saniye içinde titreşim değeri **eşiği aşar** → sistem **anında** “anomali” algılar:
  - Dijital ikiz ilgili bölgeyi kırmızıya çeker,
  - “Tahliye”, “giriş kapat” gibi öneriler çıkar.
- Yani **“şimdi”** = sensörlerin **o anda** ölçtüğü değer; depremi **olduğu anda** algılıyoruz, önceden tahmin etmiyoruz.

### 15 dakika sonra = Olay sonrası kısa vadeli model (aftermath)

Deprem olduktan sonra:

- **Artçı şoklar** zamanla (genelde) azalır → titreşim değerleri “15 dk sonra şu seviyeye inebilir” diye **kestirim** yapılabilir.
- **Tsunami riski:** Deprem deniz tabanında ise, deniz seviyesi sensörleri + model ile “15–30 dk içinde su yükselebilir” denebilir → öneri: “kıyıyı boşalt”.
- **Yapısal risk:** “Şu an kritik; 15 dk içinde hâlâ hasar değerlendirmesi gerekir” gibi **süreç** bilgisi verilebilir.

Yani **“15 dk sonra”**:
- Depremin **ne zaman** olacağını söylemez,
- “Olay **zaten oldu**; bir sonraki 15 dakikada titreşim / deniz / risk nasıl değişir, ne yapmalıyız?” sorusuna verilen **kısa vadeli sonuç**tur.

Özet:

| Soru | Cevap |
|------|--------|
| Deprem 15 dk sonra mı olacak? | Hayır; bunu **bilmiyoruz** ve proje bunu hedeflemiyor. |
| Deprem az önce oldu; şimdi ne durumdayız? | **Şimdi** = Sensörlerin anlık değeri → dijital ikiz anında kırmızı, öneri: tahliye. |
| 15 dk sonra ne bekleyebiliriz? | **15 dk sonra** = Artçı şok / tsunami / risk modeli ile “etki azalır / devam eder / deniz yükselir” gibi **olay sonrası** tahmin. |

---

## 3. Gerçek Hayatta Nasıl Algılayıp Analiz Edeceğiz?

### Adım adım (gerçek sistem)

1. **Sensörler** (kulede ve çevrede): Titreşim, deniz seviyesi, isteğe göre insan yoğunluğu → sürekli veri akışı.
2. **İletişim:** 5G/6G veya sabit ağ ile veri merkezine / edge’e gider.
3. **Anlık değerlendirme:**  
   - Titreşim eşiği aşıldığı **an** → “deprem / şiddetli titreşim” olayı tetiklenir.  
   - Deniz seviyesi anormal yükseliyorsa → tsunami / fırtına uyarısı.  
   - Bu **algılama** = olay **olduktan sonra** birkaç saniye içinde.
4. **Dijital ikiz:** Bu anlık veriyle güncellenir → hangi bölge (Temel_Sualti, Zemin_Giris, Balkon_Seyir) riskte, renkler (yeşil/turuncu/kırmızı) güncellenir.
5. **“15 dk sonra” modeli:**  
   - Geçmiş artçı şok verileri veya basit decay modeli → “titresim 15 dk sonra şu banda iner”.  
   - Tsunami modeli varsa → “deniz 15–30 dk içinde yükselir”.  
   - Sonuç: “Şu an tahliye; 15 dk sonra titreşim azalır ama yapı kontrolü gerekir” gibi **karar destek** çıkar.

Deniz + deprem: Deprem olunca deniz tarafı (tsunami, dalga) ayrı risk. Gerçek sistemde hem **titresim** hem **deniz seviyesi** sensörleri birlikte değerlendirilir; dijital ikizde zaten Temel_Sualti bölgesi deniz + titreşim ile risk alıyor — gerçek veri gelince aynı mantık, sadece veri gerçek olur.

---

## 4. Geçmiş Telemetri: Şu An Nerede, Gerçek Hayatta Nerede Olmalı?

### Şu an projede (MVP): Veritabanı yok, sadece RAM

Kodda geçmiş telemetri **sadece bellekte** tutuluyor:

- **Dosya:** `backend/app/forecast.py`
- **Değişken:** `_history` — bir **Python listesi** (bellekte).
- **İçerik:** Son **60** adet `get_current_telemetry()` çıktısı (her biri: timestamp, turist_yogunluk, titresim, deniz_seviyesi).
- **Davranış:**  
  - Her `get_forecast()` çağrısında `_update_history()` çalışır → yeni ölçüm listeye eklenir.  
  - Liste 60’ı geçince en eski silinir (`pop(0)`).  
  - Backend **yeniden başlarsa** liste sıfırlanır; kalıcı değil.

Yani:
- **Veri nereden geliyor?** Şu an **simülasyon**: `get_current_telemetry()` her çağrıda yeni sayı üretiyor; gerçek sensör yok.
- **Geçmiş nerede?** Sadece **RAM’de**, son 60 örnek; **veritabanı yok**.

### Gerçek hayatta nerede tutulmalı?

Gerçek IoT ile:

- **Kalıcı ve ölçeklenebilir** olması için **veritabanı** gerekir.
- **Zaman serisi** olduğu için uygun seçenekler:
  - **InfluxDB**, **TimescaleDB** (PostgreSQL eklentisi), **QuestDB** gibi zaman serisi veritabanları,
  - Veya klasik **PostgreSQL**’de “timestamp + sensör değerleri” tablosu.
- Akış:
  - Sensör verisi gelir → backend (veya edge) önce **veritabanına** yazar.
  - Tahmin ve risk modülleri **geçmiş veriyi** buradan okur (son 1 saat, son 24 saat vb.).
  - Böylece trend, artçı şok decay’i, “15 dk sonra” modeli gerçek geçmiş veriyle çalışır.

Özet:

| | MVP (şu an) | Gerçek sistem |
|--|--------------|----------------|
| Veri kaynağı | Simülasyon (`telemetry.py`) | IoT sensörleri (gerçek) |
| Geçmiş nerede? | RAM’de, `forecast._history` listesi, son 60 nokta | Zaman serisi veritabanı (InfluxDB, TimescaleDB vb.) |
| Backend restart | Geçmiş silinir | Geçmiş kalır |
| “15 dk sonra” hesabı | Basit ortalama + senaryo decay | Gerçek geçmiş + istatistik / fizik tabanlı model |

---

## 5. Kısa Özet (Zihinde Oturtmak İçin)

1. **Deprem anlık; biz onu önceden tahmin etmiyoruz.**  
   Sensörler deprem **olduğu anda** titreşimi görür → sistem anında alarm verir, dijital ikiz kırmızıya döner.

2. **“Şimdi”** = O anki sensör değerleri (gerçekte IoT’den).  
   **“15 dk sonra”** = Olay **zaten olduktan sonra** artçı şok / tsunami / risk için kısa vadeli model; “deprem 15 dk sonra olacak” değil.

3. **Gerçek hayatta:** Sensörler → ağ (5G/6G) → backend/edge → anlık değerlendirme + geçmiş veri → dijital ikiz + “15 dk sonra” tahmini + öneriler. Algılama = olay sonrası saniyeler içinde.

4. **Geçmiş telemetri:**  
   - **Şu an:** Sadece `forecast.py` içinde RAM’de, 60 örnek; DB yok.  
   - **Gerçek sistemde:** Zaman serisi veritabanında kalıcı tutulur; tahmin ve analiz oradan beslenir.

Bu mantıkla hem “deprem anlık, 15 dk ne anlama geliyor?” hem “gerçek hayatta nasıl algılayacağız?” hem de “geçmiş veri nerede?” soruları netlenmiş olur.
