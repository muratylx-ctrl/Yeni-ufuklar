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
  const game = read("game.js");
  assert.match(game, /game\.power \* 9 \* energyMultiplier - game\.industry \* 2 - game\.labs \* 2/);
  assert.match(game, /game\.farms \* 8 \* foodMultiplier - 7/);
  assert.match(game, /\*= topic\.multiplier/);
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
  assert.match(worker, /yeni-ufuklar-static-v2/);
  assert.match(worker, /\.\/src\/core\/game-rules\.js/);
  assert.match(worker, /respondWith\(\s*fetch\(request\)/);
});
