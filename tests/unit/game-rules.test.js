"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "../..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

function loadData() {
  const context = vm.createContext({});
  for (const file of [
    "src/data/countries.js",
    "src/data/projects.js",
    "src/data/research.js",
    "src/data/regions.js",
    "src/data/random-events.js",
    "src/core/game-config.js",
    "src/core/rival-ai.js",
    "src/core/save-validation.js",
    "src/core/game-rules.js"
  ]) {
    vm.runInContext(read(file), context, { filename: file });
  }
  return context.YeniUfuklarData;
}

const data = loadData();
const { rules } = data;

test("hiçbir seçeneğe kaynak yetmediğinde olay penceresi kilitlenmez", () => {
  const poor = { money: 0, energy: 0, food: 0, science: 0, stability: 60 };
  for (const event of data.randomEvents) {
    const choices = rules.eventChoicesFor(event, poor);
    assert.equal(choices.some((choice) => choice.affordable), true, `${event.title} en az bir seçenek sunmalı`);
  }

  const drought = data.randomEvents.find((event) => event.title === "Kuraklık tehdidi");
  const choices = rules.eventChoicesFor(drought, poor);
  assert.equal(choices.length, drought.choices.length + 1);
  assert.equal(choices.at(-1).fallback, true);
});

test("kaynak yeten olaylara yedek seçenek eklenmez", () => {
  const rich = { money: 1000, energy: 500, food: 500, science: 500, stability: 60 };
  for (const event of data.randomEvents) {
    assert.equal(rules.eventChoicesFor(event, rich).length, event.choices.length);
  }
});

test("olay etkileri hazineyi kırpmaz, stokları ve istikrarı sınırlar", () => {
  const state = { money: 15_000, energy: 990, food: 10, science: 0, stability: 99 };
  rules.applyEffect(state, { money: 35, energy: 20, food: -50, stability: 5 });
  assert.equal(state.money, 15_035);
  assert.equal(state.energy, rules.STOCK_CAP);
  assert.equal(state.food, 0);
  assert.equal(state.stability, 100);

  rules.applyEffect(state, { stability: -500 });
  assert.equal(state.stability, 20);
});

test("araştırma çarpanları açıklamalardaki yüzdelerle eşleşir", () => {
  for (const topic of data.researchTopics) {
    const percent = Number(topic.description.match(/%(\d+)/)[1]);
    assert.equal(Math.round((topic.multiplier - 1) * 100), percent, topic.name);
  }
});

test("araştırma çarpanları enerji ve gıda açığını büyütmez", () => {
  // Enerji ve gıda açığı olan bir ülke.
  const country = { industry: 8, power: 1, farms: 1, labs: 3, tech: 2 };
  const plain = rules.baseRates(country);
  const boosted = rules.baseRates(country, { energy: 1.2, food: 1.25 });
  assert.equal(plain.energy < 0 && plain.food < 0, true);
  assert.equal(boosted.energy > plain.energy, true, "akıllı şebeke açığı küçültmeli");
  assert.equal(boosted.food > plain.food, true, "hassas tarım açığı küçültmeli");
  assert.match(read("game.js"), /\*= topic\.multiplier/);
});

test("sanayi ve araştırma gıda tüketir", () => {
  const small = rules.baseRates({ industry: 2, power: 3, farms: 3, labs: 1, tech: 1 });
  const big = rules.baseRates({ industry: 6, power: 3, farms: 3, labs: 4, tech: 1 });
  assert.equal(small.food - big.food, 7);
});

test("istikrar kademeleri geliri kademeli azaltır", () => {
  assert.equal(rules.stabilityIncomeFactor(100), 1);
  assert.equal(rules.stabilityIncomeFactor(70), 1);
  assert.equal(rules.stabilityIncomeFactor(69.9), 0.9);
  assert.equal(rules.stabilityIncomeFactor(40), 0.8);
  assert.equal(rules.stabilityIncomeFactor(20), 0.65);
});

test("yatırım maliyeti her binada artar", () => {
  const industry = data.projects.industry;
  assert.deepEqual({ ...rules.projectCost(industry, 0) }, { money: 240, energy: 30 });
  assert.deepEqual({ ...rules.projectCost(industry, 2) }, { money: 312, energy: 39 });
});

test("rakipler zorluk seviyesine göre karar başına birden fazla yatırım yapabilir", () => {
  const makeRival = () => ({ money: 5000, energy: 900, food: 900, science: 0, industry: 3, power: 3, farms: 3, labs: 2, tech: 2, stability: 80, growth: 1, nextDecisionDay: 2 });
  const counts = {};
  for (const difficulty of ["easy", "normal", "hard"]) {
    const rival = makeRival();
    rules.advanceRival(rival, 2, difficulty, data.rivalAI);
    counts[difficulty] = Object.values(rival.built).reduce((sum, count) => sum + count, 0);
    assert.equal(rival.nextDecisionDay, 2 + data.rivalAI.profiles[difficulty].decisionInterval);
  }
  assert.deepEqual(counts, { easy: 1, normal: 2, hard: 2 });
});

test("gıdasız kalan rakibin istikrarı ve geliri düşer", () => {
  const rival = { money: 0, energy: 100, food: 0, science: 0, industry: 6, power: 3, farms: 0, labs: 2, tech: 2, stability: 52, growth: 1, nextDecisionDay: 99 };
  rules.advanceRival(rival, 5, "normal", data.rivalAI);
  assert.equal(rival.stability, 49);
  assert.equal(rival.money, Math.floor((20 + 6 * 13) * 0.9));
});

test("olay penceresi Esc ile kapatılamaz ve bekleyen olay kayıttan geri gelir", () => {
  const game = read("game.js");
  assert.match(game, /eventDialog\.addEventListener\("cancel", \(event\) => event\.preventDefault\(\)\)/);
  const load = game.slice(game.indexOf("function loadGame("), game.indexOf("function exportGame("));
  assert.match(load, /Number\.isInteger\(state\.pendingEvent\)/);
  assert.match(load, /openEventDialog\(\)/);

  const saved = JSON.parse(read("tests/fixtures/save-v1.json"));
  saved.state.pendingEvent = 0;
  saved.state.eventWasPaused = false;
  assert.equal(data.validateSave(saved), true);
  saved.state.pendingEvent = data.randomEvents.length;
  assert.equal(data.validateSave(saved), false);
  saved.state.pendingEvent = "0";
  assert.equal(data.validateSave(saved), false);
});

test("service worker önce ağı dener ve yeni kural dosyasını önbelleğe alır", () => {
  const worker = read("service-worker.js");
  assert.match(worker, /yeni-ufuklar-static-v\d+/);
  assert.match(worker, /\.\/src\/core\/game-rules\.js/);
  assert.match(worker, /respondWith\(\s*fetch\(request\)/);
});
