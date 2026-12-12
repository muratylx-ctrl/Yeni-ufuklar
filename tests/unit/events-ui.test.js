"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "../..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const context = vm.createContext({});
for (const file of ["src/data/countries.js", "src/data/random-events.js", "src/core/game-config.js", "src/core/game-rules.js", "src/ui/flags.js"]) {
  vm.runInContext(read(file), context, { filename: file });
}
const data = context.YeniUfuklarData;
const EFFECT_KEYS = new Set(["money", "energy", "food", "science", "stability"]);

test("en az 20 olay var ve her olayın verisi eksiksiz", () => {
  assert.equal(data.randomEvents.length >= 20, true);
  const titles = new Set();
  for (const event of data.randomEvents) {
    assert.equal(titles.has(event.title), false, `${event.title} tekrar ediyor`);
    titles.add(event.title);
    assert.equal(typeof event.icon, "string", `${event.title} simgesi yok`);
    assert.equal(event.description.length > 10, true);
    assert.equal(event.choices.length, 2, `${event.title} iki seçenek sunmalı`);
    for (const choice of event.choices) {
      assert.equal(typeof choice.title, "string");
      assert.equal(typeof choice.detail, "string");
      const keys = Object.keys(choice.effect);
      assert.equal(keys.length > 0, true, `${choice.title} bir etki içermeli`);
      for (const key of keys) {
        assert.equal(EFFECT_KEYS.has(key), true, `${choice.title}: bilinmeyen etki ${key}`);
        assert.equal(Number.isInteger(choice.effect[key]), true);
      }
    }
  }
});

test("olaylar gerçek bir ikilem sunar: her olayda en az bir seçenek bedel içerir", () => {
  for (const event of data.randomEvents) {
    const hasTradeOff = event.choices.some((choice) => Object.values(choice.effect).some((value) => value < 0));
    assert.equal(hasTradeOff, true, `${event.title} en az bir bedelli seçenek içermeli`);
  }
});

test("son görülen olaylar tekrar seçilmez", () => {
  const game = read("game.js");
  const trigger = game.slice(game.indexOf("function triggerRandomEvent("), game.indexOf("function openEventDialog("));
  assert.match(trigger, /filter\(\(index\) => !recent\.includes\(index\)\)/);
  assert.match(trigger, /slice\(-RECENT_EVENT_MEMORY\)/);

  const saved = JSON.parse(read("tests/fixtures/save-v1.json"));
  const validation = vm.createContext({});
  for (const file of ["src/data/countries.js", "src/data/projects.js", "src/data/research.js", "src/data/regions.js", "src/data/random-events.js", "src/core/game-config.js", "src/core/save-validation.js"]) {
    vm.runInContext(read(file), validation, { filename: file });
  }
  const validate = validation.YeniUfuklarData.validateSave;
  saved.state.recentEvents = [0, 5, 19];
  assert.equal(validate(saved), true);
  saved.state.recentEvents = [0, 999];
  assert.equal(validate(saved), false);
});

test("her ülkenin SVG bayrağı var ve bilinmeyen kimlik metin enjekte edemez", () => {
  for (const country of data.countries) {
    const svg = data.flagSvg(country.id);
    assert.match(svg, /^<svg class="flag" viewBox="0 0 30 20"/);
    assert.doesNotMatch(svg, /flag-unknown/);
  }
  const hostile = data.flagSvg('"><img src=x onerror=alert(1)>');
  assert.doesNotMatch(hostile, /img|onerror/);
});

test("arayüz sekmeleri ve menü tanımlı", () => {
  const html = read("index.html");
  for (const tab of ["overview", "economy", "research", "diplomacy"]) {
    assert.match(html, new RegExp(`data-tab="${tab}"`));
    assert.match(html, new RegExp(`data-panel="${tab}"`));
  }
  assert.match(html, /id="menu-dialog"/);
  assert.match(html, /role="tablist"/);
  assert.match(html, /<script src="src\/ui\/flags\.js" defer><\/script>\s*<script src="game\.js" defer>/);
});
