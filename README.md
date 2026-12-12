# Yeni Ufuklar

Gerçek zamanlı ülke yönetimi ve strateji oyunu.

## Çalıştırma

`index.html` dosyasını güncel bir tarayıcıda aç. Harici paket, derleme adımı veya internet bağlantısı gerekmez.

## Testler

Node.js 22 veya üstü ile otomatik veri ve yapılandırma testlerini çalıştır:

```sh
npm test
```

Oyun verileri `src/data/`, temel zamanlama ve kayıt sabitleri `src/core/game-config.js` altında tutulur. Tarayıcıda doğrudan açma desteği için bu dosyalar `index.html` içinde `game.js` dosyasından önce yüklenir.

## Windows uygulaması oluşturma

Windows kurulum dosyasını (`Yeni Ufuklar Setup`) ve taşınabilir `.exe` dosyasını üretmek için Node.js 22 veya üstünü kurup proje klasöründe çalıştır:

```sh
npm ci
npm run dist:win
```

Dosyalar `dist/` klasörüne çıkar. GitHub Actions da `main` dalına masaüstü uygulama değişikliği geldiğinde Windows paketlerini otomatik üretir; başarılı çalışmanın **Artifacts** bölümünden 30 gün içinde indirilebilir. Uygulama imzasız olduğu için Windows ilk açılışta yayıncı uyarısı gösterebilir.

## Oynanış zamanı

- Varsayılan hızda 1 oyun günü 1 gerçek dakikadır.
- 30 gerçek dakika 30 oyun gününe, 60 gerçek dakika 60 oyun gününe karşılık gelir.
- Hız seçeneği 2× veya 4× olduğunda günler aynı oranda daha sık işlenir (4× hızda her 15 saniyede bir gün).

## Arayüz

- Üst çubukta gün sayacı, oynat/duraklat, hız seçici ve kayıt işlemlerini toplayan menü bulunur.
- Kaynaklar, istikrar ve güç puanı her zaman görünen kartlarda izlenir.
- Yönetim dört sekmeye ayrılır: **Genel bakış** (harita, liderlik tablosu, gündem), **Ekonomi** (yatırımlar, bölgeler, politika), **Araştırma** ve **Diplomasi**.
- Telefonda sekmeler ekranın altına yerleşir.

## Oynanış

- Altı başlangıç ülkesi arasından seçim yap.
- Kolay, normal veya zor rakip seviyesini belirle.
- Oyun zamanı gerçek zamanlı akar; üst çubuktan duraklatabilir ve hızı değiştirebilirsin.
- **Kaydet** ve **Yükle** düğmeleriyle ilerlemeni aynı tarayıcı ve cihazda sakla.
- Hazine, enerji, gıda ve bilim her oyun gününde değişir.
- Sanayi, enerji, tarım ve araştırma yatırımlarını başkent, kuzey veya güney bölgesine yerleştir.
- Araştırma ağacında teknolojilerin kilidini aç; ön koşulları ve kaynak maliyetlerini gözet.
- 20 farklı rastgele ulusal gelişmede (kuraklık, grev, deprem, maden keşfi, uydu fırlatma…) karar ver; son görülen olaylar bir süre tekrar etmez ve her seçeneğin etkisi renkli etiketlerle gösterilir.
- Rakip ülkelerle ticaret, saldırmazlık paktı ve bilim ittifakı kur.
- Bilgisayar rakipleri kaynaklarına göre yatırım yapar ve zorluk seviyesine göre farklı hızda gelişir.
- Liderlik tablosunda rakiplerinin güç endeksini takip et.
- Aynı türden her yeni yatırım bir öncekinden %15 daha pahalıdır; rakipler de aynı kurala tabidir.
- İstikrar gelir verimini belirler: 70 ve üstü %100, 50–69 %90, 35–49 %80, 35'in altı %65.
- Sanayi ve araştırma merkezleri gıda tüketir; gıda kıtlığı istikrarı her gün 3 puan düşürür.
- Ticaret anlaşması 40 hazine ve 25 enerji kurulum maliyetiyle günlük +5 hazine getirir.
- 60 gün içinde 450 güç puanına ulaşıp ilk sıraya çık veya dönem sonunda lider ol.

Haritadaki kıta biçimleri ve ülke konumları temsili bir görselleştirmedir; ülke istatistikleri de oynanış dengesi için sadeleştirilmiştir.
