"use strict";

(function (global) {
  const data = global.YeniUfuklarData || (global.YeniUfuklarData = {});
  const DAY_LIMIT = 60;
const WINNING_SCORE = 450;
const TICK_DURATION = 60_000;
const SAVE_KEY = "yeni-ufuklar-save-v1";
// Aynı türden her yeni yatırımın maliyet artışı (0.15 = %15).
const COST_GROWTH = 0.15;

const difficultySettings = {
  easy: { label: "Kolay", playerIncome: 1.2, rivalGrowth: 0.72 },
  normal: { label: "Normal", playerIncome: 1, rivalGrowth: 1 },
  hard: { label: "Zor", playerIncome: 0.88, rivalGrowth: 1.15 }
};

data.config = { DAY_LIMIT, WINNING_SCORE, TICK_DURATION, SAVE_KEY, COST_GROWTH, difficultySettings };
})(globalThis);
