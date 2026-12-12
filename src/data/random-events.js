"use strict";

// Rastgele ulusal gelişmeler. Seçeneklerin sayısal etkileri arayüzde
// "effect" alanından otomatik etiketlenir; "detail" yalnızca açıklama metnidir.
(function (global) {
  const data = global.YeniUfuklarData || (global.YeniUfuklarData = {});
  const randomEvents = [
  {
    title: "Kuraklık tehdidi",
    icon: "☀",
    description: "Yağışlar azaldı; tarım bölgeleri sezon sonunda zorlanabilir.",
    choices: [
      { title: "Acil gıda ithalatı", detail: "Komşu pazarlardan hızlı alım yap.", effect: { money: -120, food: 55 } },
      { title: "Su tasarrufu programı", detail: "Sulama sistemlerini yeniden düzenle.", effect: { energy: -30, stability: 4 } }
    ]
  },
  {
    title: "Küresel talep artışı",
    icon: "↗",
    description: "Yeni pazarlar ürünlerine ilgi gösteriyor. Bu fırsatı nasıl değerlendireceksin?",
    choices: [
      { title: "Üretimi hızlandır", detail: "Fabrikalar ek vardiyaya geçer.", effect: { money: 70, energy: -20, stability: 1 } },
      { title: "Bilimsel iş birliğine yönel", detail: "Kazancı ortak Ar-Ge projelerine aktar.", effect: { money: -40, science: 35 } }
    ]
  },
  {
    title: "Bilim insanlarından teklif",
    icon: "⌬",
    description: "Araştırmacılar ulusal laboratuvarlar için yeni bir ortak program öneriyor.",
    choices: [
      { title: "Programı finanse et", detail: "Üniversite ve sanayi aynı masada buluşur.", effect: { money: -100, science: 50, stability: 2 } },
      { title: "Bütçeyi koru", detail: "Akademi hayal kırıklığına uğrar.", effect: { money: 35, stability: -2 } }
    ]
  },
  {
    title: "Ulaşım ağı aksaması",
    icon: "⛟",
    description: "Ana ticaret güzergâhındaki aksama kaynak akışını yavaşlatabilir.",
    choices: [
      { title: "Onarım ekipleri gönder", detail: "Yolları hızla yeniden aç.", effect: { energy: -25, stability: 5 } },
      { title: "Ticaret akışını yeniden düzenle", detail: "Alternatif güzergâhlara yönel.", effect: { money: -60, food: 25, energy: 20 } }
    ]
  },
  {
    title: "Enerji krizi",
    icon: "ϟ",
    description: "Bölgesel yakıt fiyatları bir gecede ikiye katlandı.",
    choices: [
      { title: "Acil yakıt ithalatı", detail: "Pahalı ama hızlı bir çözüm.", effect: { money: -110, energy: 50 } },
      { title: "Tasarruf kampanyası", detail: "Halktan tüketimi azaltmasını iste.", effect: { energy: 20, stability: -3 } }
    ]
  },
  {
    title: "Teknoloji fuarı",
    icon: "✦",
    description: "Dünyanın en büyük teknoloji fuarı bu yıl ev sahibi arıyor.",
    choices: [
      { title: "Ulusal pavyon kur", detail: "Yerli girişimleri dünyaya tanıt.", effect: { money: -90, science: 40, stability: 1 } },
      { title: "Küçük bir heyet gönder", detail: "Düşük maliyetle izlenim topla.", effect: { money: -30, science: 15 } }
    ]
  },
  {
    title: "Grev dalgası",
    icon: "✊",
    description: "Sanayi işçileri ücret artışı talebiyle iş bıraktı.",
    choices: [
      { title: "Ücretleri artır", detail: "Fabrikalar yeniden çalışmaya başlar.", effect: { money: -130, stability: 6 } },
      { title: "Müzakereyi uzat", detail: "Bütçe korunur ama gerginlik büyür.", effect: { stability: -6 } }
    ]
  },
  {
    title: "Bereketli hasat",
    icon: "✳",
    description: "Bu yıl tarlalar beklentilerin çok üzerinde ürün verdi.",
    choices: [
      { title: "Fazlayı ihraç et", detail: "Depolardaki ürünü dış pazara sat.", effect: { food: -60, money: 140 } },
      { title: "Stratejik depoya al", detail: "Zor günler için yedek oluştur.", effect: { food: 40, stability: 2 } }
    ]
  },
  {
    title: "Siber saldırı",
    icon: "⚠",
    description: "Kamu sistemlerine yönelik koordineli bir saldırı tespit edildi.",
    choices: [
      { title: "Siber güvenlik birimi kur", detail: "Uzman ekiplerle saldırıyı püskürt.", effect: { money: -100, stability: 3 } },
      { title: "Sistemleri geçici olarak kapat", detail: "Hizmetler ve araştırmalar aksar.", effect: { energy: -30, science: -15 } }
    ]
  },
  {
    title: "Yatırımcı heyeti",
    icon: "¤",
    description: "Uluslararası bir fon, altyapı projelerine ortak olmak istiyor.",
    choices: [
      { title: "İhaleyi aç", detail: "Hızlı sermaye girişi, ama özelleştirme tartışması.", effect: { money: 160, stability: -3 } },
      { title: "Yerli sermayeyi koru", detail: "Kamuoyu kararı destekler.", effect: { stability: 3 } }
    ]
  },
  {
    title: "Salgın uyarısı",
    icon: "✚",
    description: "Sağlık yetkilileri bulaşıcı bir hastalığın yayıldığını bildiriyor.",
    choices: [
      { title: "Sağlık seferberliği", detail: "Hastaneler ve gıda yardımı devreye girer.", effect: { money: -120, food: -20, stability: 5 } },
      { title: "Sınırlı önlemler", detail: "Ekonomi açık kalır, halk endişelenir.", effect: { stability: -6 } }
    ]
  },
  {
    title: "Üniversite reformu",
    icon: "⌂",
    description: "Rektörler, araştırma bütçelerinin yeniden düzenlenmesini istiyor.",
    choices: [
      { title: "Burs fonu kur", detail: "Genç araştırmacılar ülkede kalır.", effect: { money: -140, science: 60 } },
      { title: "Özel sektöre devret", detail: "Bütçe rahatlar, temel bilim zayıflar.", effect: { money: 50, science: -10 } }
    ]
  },
  {
    title: "Deprem",
    icon: "⌇",
    description: "Orta büyüklükte bir deprem sanayi bölgesinde hasara yol açtı.",
    choices: [
      { title: "Hızlı yeniden yapılanma", detail: "Devlet tüm imkânlarını seferber eder.", effect: { money: -150, energy: -20, stability: 4 } },
      { title: "Yerel ekiplerle onar", detail: "Daha ucuz ama daha yavaş.", effect: { energy: -35, stability: -2 } }
    ]
  },
  {
    title: "Güneş paneli teklifi",
    icon: "☼",
    description: "Bir üretici, toplu güneş paneli alımında büyük indirim öneriyor.",
    choices: [
      { title: "Panelleri satın al", detail: "Şebekeye hızlı enerji desteği.", effect: { money: -130, energy: 70 } },
      { title: "Pilot proje başlat", detail: "Tek bir bölgede dene.", effect: { money: -50, energy: 25 } }
    ]
  },
  {
    title: "Gıda fiyatları yükseldi",
    icon: "⚖",
    description: "Market raflarındaki fiyat artışı halkı tedirgin ediyor.",
    choices: [
      { title: "Fiyatları sübvanse et", detail: "Hazineden destek ver.", effect: { money: -90, stability: 4 } },
      { title: "Piyasaya bırak", detail: "Üretici kazanır, tüketici kızar.", effect: { money: 30, food: 20, stability: -4 } }
    ]
  },
  {
    title: "Rekor turizm sezonu",
    icon: "✈",
    description: "Ülkene gelen ziyaretçi sayısı tüm zamanların rekorunu kırdı.",
    choices: [
      { title: "Kapasiteyi artır", detail: "Oteller ve havalimanları tam gaz çalışır.", effect: { money: 120, energy: -25 } },
      { title: "Yerel festivaller düzenle", detail: "Kazancı halkla paylaş.", effect: { food: -25, stability: 4 } }
    ]
  },
  {
    title: "Maden keşfi",
    icon: "◆",
    description: "Jeologlar kuzeyde zengin bir maden yatağı buldu.",
    choices: [
      { title: "Hemen çıkarmaya başla", detail: "Hızlı gelir, çevre tepkisi.", effect: { money: 150, energy: -40, stability: -2 } },
      { title: "Çevre etüdü yaptır", detail: "Bilimsel inceleme önce gelir.", effect: { money: -40, science: 25, stability: 2 } }
    ]
  },
  {
    title: "Uydu fırlatma fırsatı",
    icon: "✧",
    description: "Uzay ajansı, ilk ulusal haberleşme uydusu için onay bekliyor.",
    choices: [
      { title: "Fırlatmayı onayla", detail: "Ulusal gurur ve bilimsel sıçrama.", effect: { money: -160, science: 70, stability: 2 } },
      { title: "Ortak fırlatmaya katıl", detail: "Maliyeti başka bir ülkeyle paylaş.", effect: { money: -60, science: 25 } }
    ]
  },
  {
    title: "Sel felaketi",
    icon: "≋",
    description: "Şiddetli yağışlar güneydeki tarım arazilerini su altında bıraktı.",
    choices: [
      { title: "Tahliye ve barınma", detail: "Etkilenen ailelere hızla ulaş.", effect: { money: -100, food: -30, stability: 3 } },
      { title: "Barajları güçlendir", detail: "Gelecekteki taşkınları önle.", effect: { energy: -40, stability: 1 } }
    ]
  },
  {
    title: "Göç dalgası",
    icon: "⇶",
    description: "Komşu bölgelerden gelen göçmenler sınır kapılarında bekliyor.",
    choices: [
      { title: "Uyum programı başlat", detail: "Yeni iş gücü ve yetenek kazan.", effect: { money: -80, food: -30, science: 15, stability: 2 } },
      { title: "Sınırları sıkılaştır", detail: "Kısa vadede düzen, uluslararası eleştiri.", effect: { money: -40, stability: -2 } }
    ]
  }
];
data.randomEvents = randomEvents;
})(globalThis);
