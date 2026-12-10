"use strict";

(function (global) {
  const data = global.YeniUfuklarData || (global.YeniUfuklarData = {});
  const randomEvents = [
  {
    title: "Kuraklık tehdidi",
    description: "Yağışlar azaldı; tarım bölgeleri sezon sonunda zorlanabilir.",
    choices: [
      { title: "Acil gıda ithalatı", detail: "120 hazine harca, 55 gıda kazan.", effect: { money: -120, food: 55 } },
      { title: "Su tasarrufu programı", detail: "30 enerji harca, istikrarı 4 artır.", effect: { energy: -30, stability: 4 } }
    ]
  },
  {
    title: "Küresel talep artışı",
    description: "Yeni pazarlar ürünlerine ilgi gösteriyor. Bu fırsatı nasıl değerlendireceksin?",
    choices: [
      { title: "Üretimi hızlandır", detail: "80 hazine ve 20 enerji harca, 150 hazine kazan.", effect: { money: 70, energy: -20, stability: 1 } },
      { title: "Bilimsel iş birliğine yönel", detail: "40 hazine harca, 35 bilim kazan.", effect: { money: -40, science: 35 } }
    ]
  },
  {
    title: "Bilim insanlarından teklif",
    description: "Araştırmacılar ulusal laboratuvarlar için yeni bir ortak program öneriyor.",
    choices: [
      { title: "Programı finanse et", detail: "100 hazine harca, 50 bilim kazan.", effect: { money: -100, science: 50, stability: 2 } },
      { title: "Bütçeyi koru", detail: "35 hazine kazan; halkın desteği hafifçe azalır.", effect: { money: 35, stability: -2 } }
    ]
  },
  {
    title: "Ulaşım ağı aksaması",
    description: "Ana ticaret güzergâhındaki aksama kaynak akışını yavaşlatabilir.",
    choices: [
      { title: "Onarım ekipleri gönder", detail: "25 enerji harca, istikrarı 5 artır.", effect: { energy: -25, stability: 5 } },
      { title: "Ticaret akışını yeniden düzenle", detail: "60 hazine harca, 25 gıda ve 20 enerji kazan.", effect: { money: -60, food: 25, energy: 20 } }
    ]
  }
];
data.randomEvents = randomEvents;
})(globalThis);
