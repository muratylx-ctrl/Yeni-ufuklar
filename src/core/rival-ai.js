"use strict";

(function (global) {
  const data = global.YeniUfuklarData || (global.YeniUfuklarData = {});
  const profiles = {
    easy: { reserve: 55, foodReserve: 55, decisionInterval: 5, maxBuilds: 1 },
    normal: { reserve: 70, foodReserve: 70, decisionInterval: 3, maxBuilds: 2 },
    hard: { reserve: 90, foodReserve: 90, decisionInterval: 2, maxBuilds: 2 }
  };

  // Rakipler de oyuncu gibi artan yatırım maliyeti öder.
  function cost(rival, id, money, energy) {
    const factor = 1 + (data.config?.COST_GROWTH ?? 0) * (rival.built?.[id] ?? 0);
    return { money: Math.round(money * factor), energy: Math.round(energy * factor) };
  }

  function chooseProject(rival, difficulty = "normal") {
    const profile = profiles[difficulty] || profiles.normal;
    const options = [
      { id: "power", ...cost(rival, "power", 180, 10), priority: rival.energy < profile.reserve ? 100 + (profile.reserve - rival.energy) * 0.8 : rival.power < 2 ? 32 : 12 },
      { id: "farm", ...cost(rival, "farm", 160, 20), priority: rival.food < profile.foodReserve ? 98 + (profile.foodReserve - rival.food) * 0.8 : rival.farms < 2 ? 28 : 10 },
      { id: "industry", ...cost(rival, "industry", 240, 30), priority: rival.industry < rival.labs + 2 ? 72 + (rival.labs + 2 - rival.industry) * 8 : rival.industry < 7 ? 38 : 18 },
      { id: "lab", ...cost(rival, "lab", 280, 35), priority: rival.labs < 2 || rival.science < 35 ? 58 + (2 - Math.min(rival.labs, 2)) * 12 + Math.max(0, 35 - rival.science) * 0.35 : rival.tech < 5 ? 34 : 14 }
    ];
    return options
      .sort((a, b) => b.priority - a.priority)
      .find((project) => rival.money >= project.money && rival.energy >= project.energy) || null;
  }
  data.rivalAI = { chooseProject, profiles };
})(globalThis);
