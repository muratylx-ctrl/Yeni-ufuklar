"use strict";

(function (global) {
  const data = global.YeniUfuklarData || (global.YeniUfuklarData = {});
  const RESOURCES = ["money", "energy", "food", "science"];
  const STOCK_CAP = 999;
  const MIN_STABILITY = 20;
  const MAX_STABILITY = 100;

  // Hiçbir seçeneğe kaynak yetmediğinde oyunun kilitlenmemesi için sunulan karar.
  const FALLBACK_CHOICE = Object.freeze({
    title: "Durumu kendi hâline bırak",
    detail: "Kaynak harcanmaz; halkın güveni sarsılır ve istikrar 3 azalır.",
    effect: Object.freeze({ stability: -3 }),
    fallback: true
  });

  function canAffordEffects(effect, state) {
    return RESOURCES.every((resource) =>
      typeof effect[resource] !== "number" || effect[resource] >= 0 || state[resource] >= Math.abs(effect[resource])
    );
  }

  function eventChoicesFor(event, state) {
    const choices = event.choices.map((choice) => ({ ...choice, affordable: canAffordEffects(choice.effect, state) }));
    if (!choices.some((choice) => choice.affordable)) choices.push({ ...FALLBACK_CHOICE, affordable: true });
    return choices;
  }

  function applyEffect(state, effect) {
    for (const resource of RESOURCES) {
      if (typeof effect[resource] !== "number") continue;
      const next = Math.max(0, state[resource] + effect[resource]);
      // Hazinenin üst sınırı yok; diğer stoklar günlük akıştaki sınırla aynı.
      state[resource] = resource === "money" ? next : Math.min(STOCK_CAP, next);
    }
    if (typeof effect.stability === "number") {
      state.stability = Math.max(MIN_STABILITY, Math.min(MAX_STABILITY, state.stability + effect.stability));
    }
  }

  const BALANCE = Object.freeze({
    foodBase: 5,
    labScience: 3,
    foodShortageStability: 3,
    trade: Object.freeze({ energy: 25, money: 40, income: 5 })
  });

  // Yatırım kimliği -> devlet istatistiği.
  const PROJECT_STATS = Object.freeze({ industry: "industry", power: "power", farm: "farms", lab: "labs" });

  // İstikrar düştükçe vergi toplama ve üretim verimi azalır.
  const STABILITY_TIERS = Object.freeze([
    Object.freeze({ min: 70, factor: 1, label: "Güçlü" }),
    Object.freeze({ min: 50, factor: 0.9, label: "Kırılgan" }),
    Object.freeze({ min: 35, factor: 0.8, label: "Huzursuz" }),
    Object.freeze({ min: 0, factor: 0.65, label: "Kriz" })
  ]);

  function stabilityTier(stability) {
    return STABILITY_TIERS.findIndex((tier) => stability >= tier.min);
  }

  function stabilityIncomeFactor(stability) {
    return STABILITY_TIERS[stabilityTier(stability)].factor;
  }

  // Çarpanlar yalnızca üretime uygulanır; tüketim sabit kalır.
  function baseRates(entity, multipliers = {}) {
    const energyMultiplier = multipliers.energy ?? 1;
    const foodMultiplier = multipliers.food ?? 1;
    return {
      money: 20 + entity.industry * 13,
      energy: entity.power * 9 * energyMultiplier - entity.industry * 2 - entity.labs * 2,
      food: entity.farms * 8 * foodMultiplier - (BALANCE.foodBase + entity.industry + entity.labs),
      science: entity.labs * BALANCE.labScience + entity.tech
    };
  }

  // Aynı türden her yeni yatırım bir öncekinden daha pahalıdır.
  function projectCost(project, built = 0) {
    const factor = 1 + (data.config?.COST_GROWTH ?? 0) * built;
    return { money: Math.round(project.money * factor), energy: Math.round(project.energy * factor) };
  }

  function advanceRival(rival, day, difficulty, ai) {
    const growth = Number.isFinite(rival.growth) ? rival.growth : 1;
    const rates = baseRates(rival);
    if (!rival.built || typeof rival.built !== "object") rival.built = {};
    rival.money += Math.floor(rates.money * growth * stabilityIncomeFactor(rival.stability));
    rival.energy = Math.max(0, Math.min(STOCK_CAP, rival.energy + Math.floor(rates.energy * growth)));
    rival.food = Math.max(0, Math.min(STOCK_CAP, rival.food + Math.floor(rates.food * growth)));
    rival.science += Math.floor(rates.science * growth);
    while (rival.science >= 100) {
      rival.science -= 100;
      rival.tech += 1;
    }
    if (rival.food <= 0) rival.stability = Math.max(MIN_STABILITY, rival.stability - BALANCE.foodShortageStability);
    else if (day % 12 === 0) rival.stability = Math.min(MAX_STABILITY, rival.stability + 1);

    if (day >= rival.nextDecisionDay) {
      const profile = ai.profiles[difficulty] || ai.profiles.normal;
      for (let build = 0; build < (profile.maxBuilds ?? 1); build += 1) {
        const project = ai.chooseProject(rival, difficulty);
        if (!project) break;
        rival.money -= project.money;
        rival.energy -= project.energy;
        rival[PROJECT_STATS[project.id]] += 1;
        rival.built[project.id] = (rival.built[project.id] ?? 0) + 1;
      }
      rival.nextDecisionDay = day + (profile.decisionInterval ?? 3);
    }
  }

  data.rules = {
    canAffordEffects, eventChoicesFor, applyEffect, FALLBACK_CHOICE, STOCK_CAP,
    BALANCE, PROJECT_STATS, STABILITY_TIERS, stabilityTier, stabilityIncomeFactor,
    baseRates, projectCost, advanceRival
  };
})(globalThis);
