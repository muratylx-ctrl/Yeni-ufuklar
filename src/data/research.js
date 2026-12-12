"use strict";

(function (global) {
  const data = global.YeniUfuklarData || (global.YeniUfuklarData = {});
  const researchTopics = [
  { id: "smart-grid", name: "Akıllı şebeke", description: "Enerji üretimini kalıcı olarak %20 artırır.", cost: 45, money: 120, icon: "ϟ", prerequisite: null, effect: "energyMultiplier", multiplier: 1.2 },
  { id: "precision-farming", name: "Hassas tarım", description: "Gıda üretimini kalıcı olarak %25 artırır.", cost: 55, money: 140, icon: "✳", prerequisite: null, effect: "foodMultiplier", multiplier: 1.25 },
  { id: "automation", name: "Endüstriyel otomasyon", description: "Sanayi gelirini kalıcı olarak %25 artırır.", cost: 75, money: 190, icon: "↗", prerequisite: "smart-grid", effect: "moneyMultiplier", multiplier: 1.25 },
  { id: "open-science", name: "Açık bilim ağı", description: "Bilim üretimini kalıcı olarak %30 artırır.", cost: 90, money: 220, icon: "⌬", prerequisite: "precision-farming", effect: "scienceMultiplier", multiplier: 1.3 }
];
data.researchTopics = researchTopics;
})(globalThis);
