"use strict";

// game.js'i sahte bir DOM içinde gerçekten çalıştırarak oyun akışını sınar.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "../..");
const scripts = [
  "src/data/countries.js",
  "src/data/projects.js",
  "src/data/research.js",
  "src/data/regions.js",
  "src/data/random-events.js",
  "src/core/game-config.js",
  "src/core/rival-ai.js",
  "src/core/save-validation.js",
  "src/core/game-rules.js",
  "src/ui/flags.js",
  "game.js"
];

function createElement(extra = {}) {
  const listeners = {};
  const element = {
    textContent: "",
    innerHTML: "",
    value: "",
    title: "",
    disabled: false,
    hidden: false,
    open: false,
    dataset: {},
    style: {},
    files: [],
    classList: { toggle() {}, add() {}, remove() {} },
    setAttribute() {},
    addEventListener(type, handler) { (listeners[type] ??= []).push(handler); },
    dispatch(type, target) {
      const event = { target, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
      for (const handler of listeners[type] ?? []) handler(event);
      return event;
    },
    showModal() { this.open = true; },
    close() { this.open = false; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    click() {},
    ...extra
  };
  return element;
}

const target = (dataset) => ({ closest: () => ({ dataset }) });

function bootGame() {
  const elements = new Map();
  const defaults = { "#speed-select": "1", "#difficulty-select": "normal", "#save-slot": "1", "#tax-policy": "balanced" };
  const projectCards = ["industry", "power", "farm", "lab"].map((id) => {
    const label = createElement();
    return createElement({ dataset: { project: id }, label, querySelector: (selector) => selector === ".project-cost" ? label : null });
  });
  const storage = new Map();
  const timers = [];
  const document = {
    querySelector(selector) {
      if (!elements.has(selector)) elements.set(selector, createElement({ value: defaults[selector] ?? "" }));
      return elements.get(selector);
    },
    querySelectorAll(selector) { return selector === ".project-card" ? projectCards : []; },
    createElement: () => createElement()
  };
  const window = {
    setInterval(handler, delay) { timers.push({ handler, delay, active: true }); return timers.length; },
    clearInterval(id) { if (timers[id - 1]) timers[id - 1].active = false; },
    setTimeout() { return 0; },
    clearTimeout() {},
    localStorage: {
      getItem: (key) => storage.has(key) ? storage.get(key) : null,
      setItem: (key, value) => storage.set(key, String(value))
    }
  };
  const context = vm.createContext({ document, window, console, Intl, Math: Object.create(Math) });
  for (const file of scripts) vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
  const run = (code) => vm.runInContext(code, context);
  const el = (selector) => document.querySelector(selector);
  const tick = () => timers.filter((timer) => timer.active).forEach((timer) => timer.handler());
  const activeDelay = () => timers.filter((timer) => timer.active).map((timer) => timer.delay);
  const start = (country = "turkiye") => {
    el("#country-picker").dispatch("click", target({ country }));
    el("#start-button").dispatch("click");
  };
  const resolveAnyEvent = () => {
    if (!el("#event-dialog").open) return false;
    const index = run("currentChoices.findIndex((choice) => choice.affordable)");
    el("#event-choices").dispatch("click", target({ choice: String(index) }));
    return true;
  };
  return { run, el, tick, activeDelay, start, resolveAnyEvent, projectCards, storage, context };
}

test("oyun başlar, olaylara karar verilerek 60 günlük dönem tamamlanır", () => {
  const game = bootGame();
  assert.equal(game.el("#setup-dialog").open, true, "kayıt yokken kurulum penceresi açılmalı");
  game.start("turkiye");
  assert.equal(game.run("state.countryId"), "turkiye");

  let events = 0;
  for (let guard = 0; guard < 500 && !game.run("state.ended"); guard += 1) {
    if (game.resolveAnyEvent()) events += 1;
    game.tick();
  }
  assert.equal(game.run("state.ended"), true);
  assert.equal(events > 0, true, "dönem boyunca en az bir olay çıkmalı");
  assert.equal(game.run("state.rivals.every((rival) => Number.isFinite(rival.score))"), true);
});

test("kaynak yokken çıkan olay yedek seçenekle çözülür ve oyun devam eder", () => {
  const game = bootGame();
  game.start();
  // Kuraklık olayının iki seçeneği de kaynak harcar.
  game.run(`state.money = 0; state.energy = 0; state.food = 0; state.science = 0;
    state.pendingEvent = randomEvents.findIndex((event) => event.title === "Kuraklık tehdidi");
    state.eventWasPaused = false; state.paused = true; openEventDialog();`);
  assert.equal(game.el("#event-dialog").open, true);
  assert.equal(game.run("currentChoices.some((choice) => choice.affordable)"), true);
  assert.equal(game.run("currentChoices.at(-1).fallback === true"), true);

  const day = game.run("state.day");
  game.resolveAnyEvent();
  assert.equal(game.el("#event-dialog").open, false);
  assert.equal(game.run("state.paused"), false);
  game.tick();
  assert.equal(game.run("state.day"), day + 1);
});

test("Esc olayı kapatmaz; kaydedip yüklemek bekleyen olayı geri getirir", () => {
  const game = bootGame();
  game.start();
  game.run("triggerRandomEvent();");
  assert.equal(game.el("#event-dialog").dispatch("cancel").defaultPrevented, true);

  game.run("persistGame(false); loadGame();");
  assert.equal(game.el("#event-dialog").open, true, "bekleyen olay yeniden açılmalı");
  assert.equal(game.run("Number.isInteger(state.pendingEvent)"), true);
  game.resolveAnyEvent();
  assert.equal(game.run("state.pendingEvent"), undefined);
});

test("aynı türden her yatırım daha pahalıdır ve fiyat etiketi güncellenir", () => {
  const game = bootGame();
  game.start();
  game.run("state.money = 5000; state.energy = 500; render();");
  const industry = game.projectCards[0];
  assert.match(industry.label.innerHTML, /¤ 240/);

  industry.dispatch("click");
  assert.equal(game.run("state.built.industry"), 1);
  assert.match(industry.label.innerHTML, /¤ 276/);
  const before = game.run("state.money");
  industry.dispatch("click");
  assert.equal(before - game.run("state.money"), 276);
});

test("hız değişince gün aralığı kısalır", () => {
  const game = bootGame();
  game.start();
  const { TICK_DURATION } = game.run("globalThis.YeniUfuklarData.config");
  assert.deepEqual(game.activeDelay(), [TICK_DURATION]);
  game.el("#speed-select").dispatch("click", target({ speed: "4" }));
  assert.deepEqual(game.activeDelay(), [TICK_DURATION / 4]);
});

test("ticaret kurulum maliyeti alır ve günlük gelir ekler", () => {
  const game = bootGame();
  game.start();
  const { trade } = game.run("rules.BALANCE");
  const moneyRate = game.run("ratesFor(state).money");
  const before = game.run("({ money: state.money, energy: state.energy })");
  game.el("#diplomacy-list").dispatch("click", { closest: () => ({ dataset: { diplomacy: "abd", action: "trade" } }) });
  assert.equal(game.run("state.money"), before.money - trade.money);
  assert.equal(game.run("state.energy"), before.energy - trade.energy);
  assert.equal(game.run("ratesFor(state).money") > moneyRate, true);
});

test("düşük istikrar geliri azaltır", () => {
  const game = bootGame();
  game.start();
  game.run("state.stability = 80;");
  const strong = game.run("ratesFor(state).money");
  game.run("state.stability = 30;");
  const crisis = game.run("ratesFor(state).money");
  assert.equal(crisis < strong, true);
  assert.equal(Math.abs(crisis / strong - 0.65) < 0.05, true);
});

test("eski kayıtlar yatırım sayacı olmadan yüklenebilir", () => {
  const game = bootGame();
  const saved = JSON.parse(fs.readFileSync(path.join(root, "tests/fixtures/save-v1.json"), "utf8"));
  game.storage.set("yeni-ufuklar-save-v1-slot-1", JSON.stringify(saved));
  game.run("loadGame();");
  assert.equal(game.run("state.countryId"), saved.state.countryId);
  assert.equal(game.run("JSON.stringify(state.built)"), JSON.stringify({ industry: 0, power: 0, farm: 0, lab: 0 }));
  assert.equal(game.run("state.rivals.every((rival) => rival.built && rival.built.industry === 0)"), true);
});
