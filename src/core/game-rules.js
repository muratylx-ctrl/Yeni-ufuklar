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

  data.rules = { canAffordEffects, eventChoicesFor, applyEffect, FALLBACK_CHOICE, STOCK_CAP };
})(globalThis);
