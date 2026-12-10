"use strict";

(function (global) {
  const data = global.YeniUfuklarData || (global.YeniUfuklarData = {});
  const DAY_LIMIT = 60;
const WINNING_SCORE = 220;
const TICK_DURATION = 1500;
const SAVE_KEY = "yeni-ufuklar-save-v1";

const difficultySettings = {
  easy: { label: "Kolay", playerIncome: 1.2, rivalGrowth: 0.72 },
  normal: { label: "Normal", playerIncome: 1, rivalGrowth: 1 },
  hard: { label: "Zor", playerIncome: 0.88, rivalGrowth: 1.35 }
};

const difficultySettings = {
  easy: { label: "Kolay", playerIncome: 1.2, rivalGrowth: 0.72 },
  normal: { label: "Normal", playerIncome: 1, rivalGrowth: 1 },
  hard: { label: "Zor", playerIncome: 0.88, rivalGrowth: 1.35 }
};
data.config = { DAY_LIMIT, WINNING_SCORE, TICK_DURATION, SAVE_KEY, difficultySettings };
})(globalThis);
