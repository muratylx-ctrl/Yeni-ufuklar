"use strict";

const { DAY_LIMIT, WINNING_SCORE, TICK_DURATION, SAVE_KEY, difficultySettings } = globalThis.YeniUfuklarData.config;
const { countries, projects, researchTopics, regions, randomEvents, rules, flagSvg } = globalThis.YeniUfuklarData;

const elements = {
  day: document.querySelector("#day-count"),
  dayLimit: document.querySelector("#day-limit"),
  dayProgress: document.querySelector("#day-progress"),
  menuButton: document.querySelector("#menu-button"),
  menuDialog: document.querySelector("#menu-dialog"),
  menuClose: document.querySelector("#menu-close"),
  eventIcon: document.querySelector("#event-icon"),
  stabilityTier: document.querySelector("#stability-tier"),
  stabilityDetail: document.querySelector("#stability-detail"),
  playerRank: document.querySelector("#player-rank"),
  researchBadge: document.querySelector("#research-badge"),
  winningScore: document.querySelector("#winning-score"),
  mapDate: document.querySelector("#map-date"),
  pauseButton: document.querySelector("#pause-button"),
  pauseIcon: document.querySelector("#pause-icon"),
  saveButton: document.querySelector("#save-button"),
  loadButton: document.querySelector("#load-button"),
  saveSlot: document.querySelector("#save-slot"),
  exportButton: document.querySelector("#export-button"),
  importButton: document.querySelector("#import-button"),
  importFile: document.querySelector("#import-file"),
  speed: document.querySelector("#speed-select"),
  difficulty: document.querySelector("#difficulty-select"),
  taxPolicy: document.querySelector("#tax-policy"),
  policyDescription: document.querySelector("#policy-description"),
  newGame: document.querySelector("#new-game-button"),
  countryPill: document.querySelector("#country-pill"),
  countryFlag: document.querySelector("#country-flag"),
  countryName: document.querySelector("#country-name"),
  countryCapital: document.querySelector("#country-capital"),
  money: document.querySelector("#money-value"),
  energy: document.querySelector("#energy-value"),
  food: document.querySelector("#food-value"),
  science: document.querySelector("#science-value"),
  moneyRate: document.querySelector("#money-rate"),
  energyRate: document.querySelector("#energy-rate"),
  foodRate: document.querySelector("#food-rate"),
  scienceRate: document.querySelector("#science-rate"),
  moneyTrend: document.querySelector("#money-trend"),
  energyTrend: document.querySelector("#energy-trend"),
  foodTrend: document.querySelector("#food-trend"),
  scienceTrend: document.querySelector("#science-trend"),
  moneyMeter: document.querySelector("#money-meter"),
  energyMeter: document.querySelector("#energy-meter"),
  foodMeter: document.querySelector("#food-meter"),
  scienceMeter: document.querySelector("#science-meter"),
  profileFlag: document.querySelector("#profile-flag"),
  profileCountry: document.querySelector("#profile-country"),
  profileCapital: document.querySelector("#profile-capital"),
  population: document.querySelector("#population-value"),
  stability: document.querySelector("#stability-value"),
  stabilityMeter: document.querySelector("#stability-meter"),
  tech: document.querySelector("#tech-value"),
  status: document.querySelector("#status-badge"),
  score: document.querySelector("#player-score"),
  goalProgress: document.querySelector("#goal-progress-bar"),
  leaderboard: document.querySelector("#leaderboard-list"),
  eventList: document.querySelector("#event-list"),
  eventCount: document.querySelector("#event-count"),
  regionList: document.querySelector("#region-list"),
  regionSelection: document.querySelector("#region-selection"),
  researchLevel: document.querySelector("#research-level"),
  researchList: document.querySelector("#research-list"),
  diplomacyList: document.querySelector("#diplomacy-list"),
  toast: document.querySelector("#toast"),
  setup: document.querySelector("#setup-dialog"),
  eventDialog: document.querySelector("#event-dialog"),
  eventTitle: document.querySelector("#event-title"),
  eventDescription: document.querySelector("#event-description"),
  eventChoices: document.querySelector("#event-choices"),
  countryPicker: document.querySelector("#country-picker"),
  startButton: document.querySelector("#start-button"),
  dialogClose: document.querySelector("#dialog-close"),
  mapCard: document.querySelector("#map-country-card"),
  mapCardFlag: document.querySelector("#map-card-flag"),
  mapCardName: document.querySelector("#map-card-name"),
  mapCardDetail: document.querySelector("#map-card-detail")
};

let state = null;
let selectedCountryId = null;
let ticker = null;
let toastTimer = null;
let events = [];
let currentEvent = null;
let currentChoices = [];
let saveWarningShown = false;
let speed = "1";

const TAB_KEY = "yeni-ufuklar-tab";
const RECENT_EVENT_MEMORY = 6;
const RESOURCE_LABELS = {
  money: { icon: "¤", name: "hazine" },
  energy: { icon: "ϟ", name: "enerji" },
  food: { icon: "✳", name: "gıda" },
  science: { icon: "⌬", name: "bilim" },
  stability: { icon: "◎", name: "istikrar" }
};

function countryById(id) {
  return countries.find((country) => country.id === id);
}

function formatNumber(value) {
  return new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 }).format(Math.floor(value));
}

const fiscalPolicies = {
  balanced: { income: 1, stability: 0, description: "Gelir ve istikrar arasında dengeli yaklaşım; ek bonus veya ceza yok." },
  growth: { income: 1.15, stability: -0.25, description: "Gelir %15 artar; büyüme istikrarı her gün belirgin biçimde aşındırır." },
  austerity: { income: 0.95, stability: 0.15, description: "Gelir yalnızca %5 azalır; tasarruf istikrarı kademeli olarak güçlendirir." },
  welfare: { income: 0.9, stability: 0.3, description: "Gelir %10 azalır; sosyal refah istikrarı daha güçlü biçimde artırır." }
};

function ratesFor(game) {
  const treaties = game.diplomacy ?? [];
  const incomeMultiplier = game.multipliers?.money ?? 1;
  const scienceMultiplier = game.multipliers?.science ?? 1;
  // Araştırma çarpanları yalnızca üretime uygulanır; tüketim açığı büyütülmez.
  const base = rules.baseRates(game, game.multipliers);
  const tradeIncome = treaties.filter((entry) => entry.trade).length * rules.BALANCE.trade.income;
  return {
    money: Math.floor((base.money + tradeIncome) * incomeMultiplier * (difficultySettings[game.difficulty]?.playerIncome ?? 1) * (fiscalPolicies[game.taxPolicy]?.income ?? 1) * rules.stabilityIncomeFactor(game.stability)),
    energy: Math.floor(base.energy),
    food: Math.floor(base.food),
    science: Math.floor((base.science + treaties.filter((entry) => entry.alliance).length * 3) * scienceMultiplier)
  };
}

function scoreFor(game) {
  return Math.floor(
    game.industry * 10 +
    game.power * 7 +
    game.farms * 5 +
    game.tech * 12 +
    game.labs * 7 +
    game.science * 0.3 +
    game.money * 0.01 +
    game.stability * 0.1
  );
}

function emptyBuilt() {
  return { industry: 0, power: 0, farm: 0, lab: 0 };
}

function normalizeBuilt(built) {
  const result = emptyBuilt();
  for (const key of Object.keys(result)) {
    if (Number.isInteger(built?.[key]) && built[key] >= 0) result[key] = built[key];
  }
  return result;
}

function costOf(projectId) {
  return rules.projectCost(projects[projectId], state?.built?.[projectId] ?? 0);
}

function createRivals(playerId, difficulty) {
  return countries
    .filter((country) => country.id !== playerId)
    .map((country, index) => {
      const rival = {
      id: country.id,
      name: country.shortName,
      flag: country.flag,
      money: country.money,
      energy: country.energy,
      food: country.food,
      science: country.science,
      industry: country.industry,
      power: country.power,
      farms: country.farms,
      labs: country.labs,
      tech: country.tech,
      stability: country.stability,
      growth: (0.85 + (index % 3) * 0.13) * difficultySettings[difficulty].rivalGrowth,
      nextDecisionDay: 3 + (index % 3),
      built: emptyBuilt()
      };
      rival.score = scoreFor(rival);
      return rival;
    });
}

function setSpeed(value) {
  speed = ["1", "2", "4"].includes(String(value)) ? String(value) : "1";
  elements.speed.querySelectorAll("[data-speed]").forEach((button) => {
    button.setAttribute("aria-checked", String(button.dataset.speed === speed));
  });
}

function switchTab(name) {
  const tabs = [...document.querySelectorAll("[data-tab]")];
  if (!tabs.some((tab) => tab.dataset.tab === name)) name = "overview";
  tabs.forEach((tab) => tab.setAttribute("aria-selected", String(tab.dataset.tab === name)));
  document.querySelectorAll("[data-panel]").forEach((panel) => { panel.hidden = panel.dataset.panel !== name; });
  try { window.localStorage.setItem(TAB_KEY, name); } catch (error) { /* tercih kaydedilemezse sorun değil */ }
}

function effectChips(effect) {
  const chips = Object.entries(RESOURCE_LABELS)
    .filter(([key]) => typeof effect[key] === "number" && effect[key] !== 0)
    .map(([key, label]) => {
      const value = effect[key];
      return `<span class="effect-chip ${value > 0 ? "gain" : "loss"}">${value > 0 ? "+" : "−"}${Math.abs(value)} ${label.icon} ${label.name}</span>`;
    });
  return chips.length ? chips.join("") : '<span class="effect-chip neutral">Kaynak etkisi yok</span>';
}

function renderCountryPicker() {
  elements.countryPicker.innerHTML = countries.map((country) => `
    <button class="country-option" type="button" data-country="${country.id}" aria-pressed="false">
      <span class="option-head">${flagSvg(country.id)}
        <span class="option-copy"><strong>${escapeHtml(country.shortName)}</strong><small>${escapeHtml(country.capital)}</small></span>
      </span>
      <span class="option-stats">
        <span data-tone="money"><i>¤</i>${country.money}</span>
        <span data-tone="energy"><i>ϟ</i>${country.energy}</span>
        <span data-tone="food"><i>✳</i>${country.food}</span>
        <span data-tone="science"><i>⌬</i>${country.labs}</span>
      </span>
    </button>
  `).join("");
}

function chooseCountry(id) {
  const country = countryById(id);
  if (!country) return;
  selectedCountryId = id;
  elements.countryPicker.querySelectorAll(".country-option").forEach((button) => {
    const selected = button.dataset.country === id;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  elements.startButton.disabled = false;
  elements.startButton.textContent = `${country.shortName} ile başla →`;
  document.querySelectorAll(".map-marker").forEach((marker) => {
    marker.classList.toggle("selected", marker.dataset.country === id);
  });
}

function setDialog(open) {
  if (open) {
    if (state) elements.dialogClose.hidden = false;
    selectedCountryId = state?.countryId ?? null;
    if (selectedCountryId) chooseCountry(selectedCountryId);
    else {
      elements.startButton.disabled = true;
      elements.startButton.textContent = "Ülkeni seç";
      document.querySelectorAll(".country-option").forEach((button) => {
        button.classList.remove("selected");
        button.setAttribute("aria-pressed", "false");
      });
    }
    elements.setup.showModal();
  } else if (elements.setup.open) {
    elements.setup.close();
  }
}

function startGame() {
  if (!selectedCountryId) return;
  const country = countryById(selectedCountryId);
  state = {
    ...country,
    countryId: country.id,
    day: 1,
    money: country.money,
    energy: country.energy,
    food: country.food,
    science: country.science,
    difficulty: elements.difficulty.value,
    taxPolicy: "balanced",
    rivals: createRivals(country.id, elements.difficulty.value),
    diplomacy: countries.filter((other) => other.id !== country.id).map((other, index) => ({
      countryId: other.id,
      relation: 5 + (index % 4) * 5,
      trade: false,
      pact: false,
      alliance: false
    })),
    regions: regions.map((region, index) => ({
      id: region.id,
      name: region.name,
      description: region.description,
      buildings: { industry: index === 1 ? 1 : 0, power: 0, farm: index === 2 ? 1 : 0, lab: index === 0 ? 1 : 0 }
    })),
    selectedRegion: "capital",
    built: emptyBuilt(),
    researched: [],
    multipliers: { money: 1, energy: 1, food: 1, science: 1 },
    nextEventDay: 6 + Math.floor(Math.random() * 4),
    recentEvents: [],
    paused: false,
    ended: false
  };
  events = [];
  addEvent("✦", `${country.shortName} yönetimi başladı`, "Geleceğini şekillendirecek ilk gün.");
  setDialog(false);
  render();
  persistGame(false);
  startTicker();
  showToast(`${country.shortName} için yeni bir dönem başlıyor.`);
}

// Hız arttıkça günler toplu değil, daha sık işlenir (4× hızda her 15 saniyede bir gün).
function startTicker() {
  if (ticker) window.clearInterval(ticker);
  ticker = window.setInterval(() => {
    if (!state || state.paused || state.ended) return;
    advanceDay();
    render();
    persistGame(false);
  }, TICK_DURATION / Number(speed));
}

function advanceDay() {
  if (!state || state.ended) return;
  state.day += 1;
  const stabilityTierBefore = rules.stabilityTier(state.stability);
  const rates = ratesFor(state);
  state.money = Math.max(0, state.money + rates.money);
  state.energy = Math.max(0, Math.min(999, state.energy + rates.energy));
  state.food = Math.max(0, Math.min(999, state.food + rates.food));
  state.science = Math.max(0, Math.min(999, state.science + rates.science));
  advanceRivals();
  state.stability = Math.max(20, Math.min(100, state.stability + (fiscalPolicies[state.taxPolicy]?.stability ?? 0)));

  if (state.science >= 100) {
    while (state.science >= 100) {
      state.science -= 100;
      state.tech += 1;
    }
    addEvent("⌬", "Teknolojik atılım", `Bilim yatırımları teknoloji seviyeni ${state.tech} yaptı.`);
  }

  if (state.food <= 0) {
    state.stability = Math.max(20, state.stability - rules.BALANCE.foodShortageStability);
    addEvent("!", "Gıda stokları kritik", "Sanayi ve araştırma gıda tüketir; tarımı artırmak istikrarı korur.");
  } else if (state.energy <= 0) {
    state.stability = Math.max(20, state.stability - 1);
    addEvent("ϟ", "Enerji açığı", "Yeni bir santral kurarak açığı kapat.");
  } else if (state.day % 12 === 0) {
    state.stability = Math.min(100, state.stability + 1);
    addEvent("✦", "Ulusal istikrar yükseldi", "Düzenli kaynak akışı halkın güvenini artırıyor.");
  }

  const stabilityTierAfter = rules.stabilityTier(state.stability);
  if (stabilityTierAfter !== stabilityTierBefore) {
    const tier = rules.STABILITY_TIERS[stabilityTierAfter];
    const worse = stabilityTierAfter > stabilityTierBefore;
    addEvent(worse ? "!" : "✦", `İstikrar: ${tier.label}`, `Gelir verimi artık %${Math.round(tier.factor * 100)}.`);
    if (worse) showToast(`İstikrar düştü: gelir verimi %${Math.round(tier.factor * 100)}.`, true);
  }

  if (!state.ended && state.day >= state.nextEventDay) triggerRandomEvent();

  const ranking = getRanking();
  const playerRank = ranking.findIndex((entry) => entry.isPlayer) + 1;
  if (scoreFor(state) >= WINNING_SCORE && playerRank === 1) {
    state.ended = true;
    addEvent("★", "Küresel liderlik sağlandı", "Ekonomik ve teknolojik hedefe ulaştın.");
    showToast("Tebrikler! Dünya lideri oldun.");
  } else if (state.day >= DAY_LIMIT) {
    state.ended = true;
    const winner = ranking[0];
    if (winner?.isPlayer) {
      addEvent("★", "60 günlük dönem tamamlandı", "Ülken dünya liderliğini korudu.");
      showToast("Dönem tamamlandı — dünya lideri sensin.");
    } else {
      addEvent("⌁", "60 günlük dönem tamamlandı", `${winner?.name ?? "Bir rakip"} liderliği aldı. Yeni stratejiyle tekrar dene.`);
      showToast("Dönem tamamlandı. Yeni bir strateji deneyebilirsin.", true);
    }
  }
}

function advanceRivals() {
  state.rivals.forEach((rival) => {
    rules.advanceRival(rival, state.day, state.difficulty, globalThis.YeniUfuklarData.rivalAI);
    rival.score = scoreFor(rival);
  });
}
// Son görülen olaylar bir süre tekrar çıkmaz.
function triggerRandomEvent() {
  const recent = Array.isArray(state.recentEvents) ? state.recentEvents : [];
  const candidates = randomEvents.map((_, index) => index).filter((index) => !recent.includes(index));
  const pool = candidates.length ? candidates : randomEvents.map((_, index) => index);
  state.pendingEvent = pool[Math.floor(Math.random() * pool.length)];
  state.recentEvents = [...recent, state.pendingEvent].slice(-RECENT_EVENT_MEMORY);
  state.eventWasPaused = state.paused;
  state.paused = true;
  state.nextEventDay = state.day + 6 + Math.floor(Math.random() * 4);
  openEventDialog();
}

// Bekleyen olayı gösterir. Olay kayda yazıldığı için kaydet/yükle ile atlanamaz.
function openEventDialog() {
  const event = randomEvents[state.pendingEvent];
  if (!event) {
    delete state.pendingEvent;
    return;
  }
  currentEvent = event;
  currentChoices = rules.eventChoicesFor(event, state);
  elements.eventIcon.textContent = event.icon ?? "✦";
  elements.eventTitle.textContent = event.title;
  elements.eventDescription.textContent = event.description;
  elements.eventChoices.innerHTML = currentChoices.map((choice, index) => `
    <button class="event-choice${choice.fallback ? " fallback" : ""}" type="button" data-choice="${index}" ${choice.affordable ? "" : "disabled"}>
      <strong>${escapeHtml(choice.title)}</strong>
      <small>${escapeHtml(choice.detail)}</small>
      <span class="effect-chips">${effectChips(choice.effect)}</span>
      ${choice.affordable ? "" : '<span class="choice-warning">Yetersiz kaynak</span>'}
    </button>
  `).join("");
  if (!elements.eventDialog.open) elements.eventDialog.showModal();
}

function resolveEvent(choiceIndex) {
  if (!state || !currentEvent) return;
  const choice = currentChoices[choiceIndex];
  if (!choice) return;
  const effect = choice.effect;
  if (!rules.canAffordEffects(effect, state)) return showToast("Bu karar için yeterli kaynak yok.", true);
  rules.applyEffect(state, effect);
  addEvent("✦", currentEvent.title, choice.title);
  currentEvent = null;
  currentChoices = [];
  delete state.pendingEvent;
  elements.eventDialog.close();
  state.paused = state.eventWasPaused;
  render();
  persistGame(false);
  showToast("Kararın ulusal gündeme yansıdı.");
}

function getRanking() {
  if (!state) return [];
  return [
    { id: state.countryId, name: state.shortName, flag: state.flag, score: scoreFor(state), isPlayer: true },
    ...state.rivals.map((rival) => ({ ...rival, isPlayer: false }))
  ].sort((a, b) => b.score - a.score);
}

function invest(projectId) {
  if (!state || state.ended) {
    showToast("Önce bir ülke seçip oyuna başlamalısın.", true);
    return;
  }
  const project = projects[projectId];
  if (!project) return;
  const cost = costOf(projectId);
  if (state.money < cost.money || state.energy < cost.energy) {
    const missing = state.money < cost.money ? "hazine" : "enerji";
    showToast(`Bu yatırım için yeterli ${missing} yok.`, true);
    return;
  }
  state.money -= cost.money;
  state.energy -= cost.energy;
  project.apply(state);
  state.built[projectId] += 1;
  const region = state.regions.find((entry) => entry.id === state.selectedRegion);
  if (region) region.buildings[projectId] += 1;
  addEvent(project.symbol, `${project.name} tamamlandı`, `${cost.money} hazine ve ${cost.energy} enerji kullanıldı.`);
  render();
  persistGame(false);
  showToast(`${project.name} yatırımı üretime başladı.`);
}

function research(topicId) {
  if (!state || state.ended) {
    showToast("Araştırma yapmak için önce oyuna başlamalısın.", true);
    return;
  }
  const topic = researchTopics.find((entry) => entry.id === topicId);
  if (!topic || state.researched.includes(topicId)) return;
  if (topic.prerequisite && !state.researched.includes(topic.prerequisite)) {
    showToast("Önce bu araştırmanın ön koşulunu tamamla.", true);
    return;
  }
  if (state.science < topic.cost || state.money < topic.money) {
    showToast("Bu araştırma için yeterli bilim veya hazine yok.", true);
    return;
  }
  state.science -= topic.cost;
  state.money -= topic.money;
  state.researched.push(topicId);
  state.multipliers[topic.effect.replace("Multiplier", "")] *= topic.multiplier;
  state.tech += 1;
  addEvent(topic.icon, `Araştırma tamamlandı: ${topic.name}`, topic.description);
  render();
  persistGame(false);
  showToast(`${topic.name} teknolojisi araştırıldı.`);
}

function conductDiplomacy(countryId, action) {
  if (!state || state.ended) {
    showToast("Diplomasi için önce oyuna başlamalısın.", true);
    return;
  }
  const relation = state.diplomacy.find((entry) => entry.countryId === countryId);
  const country = countryById(countryId);
  if (!relation || !country) return;
  if (action === "trade") {
    if (relation.trade) return;
    const trade = rules.BALANCE.trade;
    if (state.energy < trade.energy || state.money < trade.money) {
      return showToast(`Ticaret anlaşması için ${trade.money} hazine ve ${trade.energy} enerji gerekli.`, true);
    }
    state.energy -= trade.energy;
    state.money -= trade.money;
    relation.trade = true;
    relation.relation = Math.min(100, relation.relation + 10);
  } else if (action === "pact") {
    if (relation.pact) return;
    if (state.money < 100) return showToast("Saldırmazlık paktı için 100 hazine gerekli.", true);
    state.money -= 100;
    relation.pact = true;
    relation.relation = Math.min(100, relation.relation + 15);
    state.stability = Math.min(100, state.stability + 2);
  } else if (action === "alliance") {
    if (relation.alliance) return;
    if (!relation.pact || relation.relation < 30) return showToast("İttifak için önce pakt kurup ilişkileri geliştirmelisin.", true);
    if (state.money < 180 || state.science < 20) return showToast("İttifak için 180 hazine ve 20 bilim gerekli.", true);
    state.money -= 180;
    state.science -= 20;
    relation.alliance = true;
    relation.relation = Math.min(100, relation.relation + 20);
  }
  addEvent("⇄", `${country.shortName} ile diplomasi`, action === "trade" ? `Ticaret anlaşması yürürlüğe girdi: günlük +${rules.BALANCE.trade.income} hazine.` : action === "pact" ? "Saldırmazlık paktı imzalandı." : "Bilim ortaklığı içeren ittifak kuruldu.");
  render();
  persistGame(false);
  showToast(`${country.shortName} ile diplomatik adım tamamlandı.`);
}

function selectRegion(regionId) {
  if (!state) return;
  const region = state.regions.find((entry) => entry.id === regionId);
  if (!region) return;
  state.selectedRegion = region.id;
  renderRegions();
}

function renderRegions() {
  if (!state) {
    elements.regionList.innerHTML = '<div class="empty-state">Bölgeleri yönetmek için ülkeni seç.</div>';
    return;
  }
  elements.regionList.innerHTML = state.regions.map((region) => {
    const count = Object.values(region.buildings).reduce((total, buildings) => total + buildings, 0);
    return `<button type="button" class="region-card${region.id === state.selectedRegion ? " active" : ""}" data-region="${escapeHtml(region.id)}" aria-pressed="${region.id === state.selectedRegion}">
      <span class="region-symbol" aria-hidden="true">${escapeHtml(regions.find((entry) => entry.id === region.id)?.icon ?? "⌖")}</span>
      <span class="region-copy"><strong>${escapeHtml(region.name)}</strong><small>${escapeHtml(region.description)}</small></span>
      <span class="region-buildings">${count} yatırım</span>
    </button>`;
  }).join("");
  const selected = state.regions.find((region) => region.id === state.selectedRegion);
  elements.regionSelection.innerHTML = `Seçili bölge: <strong>${escapeHtml(selected?.name ?? "Başkent bölgesi")}</strong>`;
}

function renderResearch() {
  if (!state) {
    elements.researchList.innerHTML = '<div class="empty-state">Araştırmalar oyuna başladıktan sonra açılır.</div>';
    elements.researchLevel.textContent = "SEVİYE 0";
    elements.researchBadge.hidden = true;
    return;
  }
  elements.researchLevel.textContent = `SEVİYE ${state.researched.length}/${researchTopics.length}`;
  let ready = 0;
  elements.researchList.innerHTML = researchTopics.map((topic) => {
    const complete = state.researched.includes(topic.id);
    const unlocked = !topic.prerequisite || state.researched.includes(topic.prerequisite);
    const affordable = state.science >= topic.cost && state.money >= topic.money;
    const canResearch = !complete && unlocked && affordable && !state.ended;
    if (canResearch) ready += 1;
    const status = complete ? "complete" : !unlocked ? "locked" : canResearch ? "ready" : "waiting";
    const label = { complete: "Tamamlandı", locked: "Kilitli", ready: "Hazır", waiting: "Kaynak bekleniyor" }[status];
    const prerequisite = researchTopics.find((entry) => entry.id === topic.prerequisite);
    return `<article class="research-card ${status}">
      <div class="research-top">
        <span class="research-icon" aria-hidden="true">${escapeHtml(topic.icon)}</span>
        <div><span class="research-state">${label}</span><strong>${escapeHtml(topic.name)}</strong></div>
      </div>
      <p>${escapeHtml(topic.description)}</p>
      ${prerequisite ? `<span class="research-req">Ön koşul: ${escapeHtml(prerequisite.name)}</span>` : ""}
      <div class="research-bottom">
        <span class="research-cost">⌬ ${topic.cost} · ¤ ${topic.money}</span>
        <button class="small-button" type="button" data-research="${escapeHtml(topic.id)}" ${canResearch ? "" : "disabled"}>${complete ? "✓ Tamam" : unlocked ? "Araştır" : "Kilitli"}</button>
      </div>
    </article>`;
  }).join("");
  elements.researchBadge.hidden = ready === 0;
  elements.researchBadge.textContent = String(ready);
}

function renderDiplomacy() {
  if (!state) {
    elements.diplomacyList.innerHTML = '<div class="empty-state">Diplomasi için önce ülkeni seç.</div>';
    return;
  }
  const trade = rules.BALANCE.trade;
  elements.diplomacyList.innerHTML = state.diplomacy.map((relation) => {
    const country = countryById(relation.countryId);
    const rival = state.rivals.find((entry) => entry.id === relation.countryId);
    const status = relation.alliance ? "Müttefik" : relation.pact ? "Saldırmazlık paktı" : relation.trade ? "Ticaret ortağı" : "Bağımsız ilişki";
    const tags = [relation.trade && "Ticaret", relation.pact && "Pakt", relation.alliance && "İttifak"].filter(Boolean);
    const action = (type, done, blocked, label, cost) => `<button type="button" class="${done ? "done" : ""}" data-diplomacy="${escapeHtml(country.id)}" data-action="${type}" ${done || blocked || state.ended ? "disabled" : ""}>${done ? `✓ ${label}` : label}<small>${done ? "aktif" : cost}</small></button>`;
    return `<article class="diplomacy-card">
      <div class="diplomacy-top">
        ${flagSvg(country.id)}
        <div><strong>${escapeHtml(country.shortName)}</strong><span class="diplomacy-status">${status}</span></div>
        <span class="diplomacy-score" title="Güç puanı">★ ${formatNumber(rival?.score ?? 0)}</span>
      </div>
      <div class="relation">
        <div class="relation-label"><span>İlişki</span><b>${relation.relation}/100</b></div>
        <div class="relation-track"><i style="width:${Math.max(2, Math.min(100, relation.relation))}%"></i></div>
      </div>
      <div class="treaty-tags">${tags.length ? tags.map((tag) => `<span class="treaty-tag">${tag}</span>`).join("") : '<span class="treaty-tag none">Anlaşma yok</span>'}</div>
      <div class="diplomacy-actions">
        ${action("trade", relation.trade, state.energy < trade.energy || state.money < trade.money, "Ticaret", `¤${trade.money} ϟ${trade.energy}`)}
        ${action("pact", relation.pact, state.money < 100, "Pakt", "¤100")}
        ${action("alliance", relation.alliance, !relation.pact || relation.relation < 30 || state.money < 180 || state.science < 20, "İttifak", relation.pact && relation.relation >= 30 ? "¤180 ⌬20" : "pakt + 30 ilişki")}
      </div>
    </article>`;
  }).join("");
}

function addEvent(symbol, title, detail) {
  events.unshift({ symbol, title, detail, day: state?.day ?? 1 });
  events = events.slice(0, 4);
  renderEvents();
}

function renderEvents() {
  elements.eventCount.textContent = String(Math.max(events.length, 1)).padStart(2, "0");
  if (!events.length) {
    elements.eventList.innerHTML = '<div class="empty-state">Ülkeni seç ve ilk kararını ver.</div>';
    return;
  }
  elements.eventList.innerHTML = events.map((event) => `
    <div class="event-item">
      <span class="event-type" aria-hidden="true">${escapeHtml(event.symbol)}</span>
      <span><strong>${escapeHtml(event.title)}</strong><small>${escapeHtml(event.detail)}</small></span>
      <time>GÜN ${String(event.day).padStart(2, "0")}</time>
    </div>
  `).join("");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function setResource(id, value, rate, capacity = 1000) {
  const valueElement = elements[id];
  valueElement.textContent = formatNumber(value);
  elements[`${id}Rate`].textContent = `${rate >= 0 ? "+" : ""}${formatNumber(rate)}`;
  const trend = elements[`${id}Trend`];
  trend.textContent = `${rate >= 0 ? "↗" : "↘"} ${rate >= 0 ? "+" : ""}${formatNumber(rate)}`;
  trend.classList.toggle("positive", rate >= 0);
  trend.classList.toggle("negative", rate < 0);
  elements[`${id}Meter`].style.width = `${Math.max(3, Math.min(100, value / capacity * 100))}%`;
}

function renderMap(country) {
  document.querySelectorAll(".map-marker").forEach((marker) => {
    marker.classList.toggle("home", marker.dataset.country === country.id);
    marker.classList.remove("selected");
  });
  elements.mapCardFlag.innerHTML = flagSvg(country.id);
  elements.mapCardName.textContent = country.name;
  elements.mapCardDetail.textContent = `${country.capital} · Başkent`;
  elements.mapCard.hidden = false;
  elements.mapDate.textContent = `GÜN ${String(state.day).padStart(2, "0")}`;
  elements.countryPill.hidden = false;
  elements.countryFlag.innerHTML = flagSvg(country.id);
  elements.countryName.textContent = country.shortName;
  elements.countryCapital.textContent = country.capital;
}

function renderLeaderboard() {
  const ranking = getRanking();
  const top = Math.max(WINNING_SCORE, ...ranking.map((entry) => entry.score));
  elements.leaderboard.innerHTML = ranking.map((entry, index) => `
    <div class="leader-row${entry.isPlayer ? " is-player" : ""}">
      <span class="leader-rank">${String(index + 1).padStart(2, "0")}</span>
      <span class="leader-flag">${flagSvg(entry.id)}</span>
      <span class="leader-main">
        <span class="leader-country">${escapeHtml(entry.name)}${entry.isPlayer ? '<span class="you-tag">SEN</span>' : ""}</span>
        <span class="leader-bar"><i style="width:${Math.max(2, Math.min(100, entry.score / top * 100))}%"></i></span>
      </span>
      <strong class="leader-score">${formatNumber(entry.score)}</strong>
    </div>
  `).join("");
  return ranking;
}

function render() {
  if (!state) {
    renderRegions();
    renderResearch();
    renderDiplomacy();
    return;
  }
  const country = countryById(state.countryId);
  const rates = ratesFor(state);
  const score = scoreFor(state);
  elements.day.textContent = String(state.day).padStart(2, "0");
  elements.dayProgress.style.width = `${Math.min(100, state.day / DAY_LIMIT * 100)}%`;
  elements.mapDate.textContent = `GÜN ${String(state.day).padStart(2, "0")}`;
  elements.pauseIcon.textContent = state.paused ? "▶" : "Ⅱ";
  elements.pauseButton.setAttribute("aria-label", state.paused ? "Oyuna devam et" : "Oyunu duraklat");
  elements.pauseButton.title = state.paused ? "Devam et" : "Duraklat";
  elements.status.classList.toggle("live", !state.paused && !state.ended);
  elements.status.innerHTML = `<i></i> ${state.ended ? "DÖNEM BİTTİ" : state.paused ? "DURAKLATILDI" : "CANLI"}`;
  elements.profileFlag.innerHTML = flagSvg(country.id);
  elements.profileCountry.textContent = country.shortName;
  elements.profileCapital.textContent = country.capital;
  elements.population.textContent = country.population;
  const stabilityTier = rules.STABILITY_TIERS[rules.stabilityTier(state.stability)];
  const stabilityTrend = fiscalPolicies[state.taxPolicy]?.stability ?? 0;
  elements.stability.textContent = `${Math.floor(state.stability)}%`;
  elements.stabilityTier.textContent = stabilityTier.label;
  elements.stabilityTier.classList.toggle("positive", stabilityTier.factor === 1);
  elements.stabilityTier.classList.toggle("negative", stabilityTier.factor < 1);
  elements.stabilityDetail.textContent = `gelir verimi %${Math.round(stabilityTier.factor * 100)}${stabilityTrend ? ` · ${stabilityTrend > 0 ? "+" : ""}${stabilityTrend}/gün` : ""}`;
  elements.stabilityMeter.style.width = `${state.stability}%`;
  elements.tech.textContent = `Seviye ${state.tech} · ${state.labs} merkez`;
  const policy = fiscalPolicies[state.taxPolicy] ? state.taxPolicy : "balanced";
  elements.taxPolicy.querySelectorAll("[value]").forEach((button) => {
    button.setAttribute("aria-checked", String(button.value === policy));
    button.disabled = state.ended;
  });
  elements.policyDescription.textContent = fiscalPolicies[policy].description;
  elements.score.textContent = formatNumber(score);
  elements.goalProgress.style.width = `${Math.min(100, score / WINNING_SCORE * 100)}%`;
  setResource("money", state.money, rates.money, 1800);
  setResource("energy", state.energy, rates.energy, 350);
  setResource("food", state.food, rates.food, 350);
  setResource("science", state.science, rates.science, 100);
  renderMap(country);
  const ranking = renderLeaderboard();
  const rank = ranking.findIndex((entry) => entry.isPlayer) + 1;
  elements.playerRank.textContent = `${rank}. sıra`;
  elements.playerRank.classList.toggle("positive", rank === 1);
  renderRegions();
  renderResearch();
  renderDiplomacy();
  elements.saveButton.disabled = false;
  elements.loadButton.disabled = !hasSavedGame();
  document.querySelectorAll(".project-card").forEach((button) => {
    const id = button.dataset.project;
    const cost = costOf(id);
    const label = button.querySelector(".project-cost");
    if (label) label.innerHTML = `¤ ${cost.money} <i>·</i> ϟ ${cost.energy}`;
    const owned = button.querySelector(".project-owned");
    if (owned) owned.textContent = `${state[rules.PROJECT_STATS[id]]} adet`;
    button.disabled = state.ended || state.money < cost.money || state.energy < cost.energy;
  });
}

function desktopSaveAvailable() {
  return Boolean(window.yeniUfuklarStorage);
}

function readSave(slot) {
  if (desktopSaveAvailable()) return window.yeniUfuklarStorage.load(slot);
  return window.localStorage.getItem(`${SAVE_KEY}-slot-${slot}`) ||
    (slot === "1" ? window.localStorage.getItem(SAVE_KEY) : null);
}

function writeSave(slot, raw) {
  if (desktopSaveAvailable()) {
    const result = window.yeniUfuklarStorage.save(slot, raw);
    if (!result || !result.ok) throw new Error(result && result.error ? result.error : "Dosyaya yazılamadı");
    return;
  }
  window.localStorage.setItem(`${SAVE_KEY}-slot-${slot}`, raw);
}

function currentSaveKey() {
  return `${SAVE_KEY}-slot-${elements.saveSlot.value}`;
}

function hasSavedGame() {
  try {
    return Boolean(readSave(elements.saveSlot.value));
  } catch (error) {
    return false;
  }
}

function persistGame(showNotice = true) {
  if (!state) {
    if (showNotice) showToast("Kaydedilecek bir oyun bulunamadı.", true);
    return false;
  }
  try {
    writeSave(elements.saveSlot.value, JSON.stringify({
      version: 1,
      savedAt: new Date().toISOString(),
      state,
      events,
      speed
    }));
    saveWarningShown = false;
    elements.loadButton.disabled = false;
    if (showNotice) showToast("Oyunun bu cihazda kaydedildi.");
    return true;
  } catch (error) {
    console.error("Oyun kaydedilemedi.", error);
    if (!saveWarningShown || showNotice) showToast("Kayıt başarısız. Tarayıcı depolama alanı kullanılamıyor.", true);
    saveWarningShown = true;
    return false;
  }
}

function loadGame() {
  let saved;
  try {
    const raw = readSave(elements.saveSlot.value);
    if (!raw) return showToast("Bu cihazda kayıtlı oyun bulunamadı.", true);
    if (raw.length > 256_000) {
      return showToast("Kayıt dosyası güvenli boyut sınırını aşıyor.", true);
    }
    saved = JSON.parse(raw);
  } catch (error) {
    console.error("Kayıt okunamadı.", error);
    return showToast("Kayıt dosyası okunamadı veya bozulmuş.", true);
  }
  const game = saved?.state;
  if (!globalThis.YeniUfuklarData.validateSave(saved)) {
    return showToast("Kayıt uyumsuz veya bozuk; yeni oyun başlat.", true);
  }

  state = game;
  if (!fiscalPolicies[state.taxPolicy]) state.taxPolicy = "balanced";
  // Eski kayıtlarda yatırım sayacı yoktur; sıfırdan başlatılır.
  state.built = normalizeBuilt(state.built);
  state.rivals.forEach((rival) => { rival.built = normalizeBuilt(rival.built); });
  state.paused = true;
  events = saved.events.filter((event) =>
    event && typeof event.symbol === "string" &&
    typeof event.title === "string" && typeof event.detail === "string" &&
    Number.isFinite(event.day)
  ).slice(0, 4);
  setSpeed(saved.speed);
  elements.difficulty.value = state.difficulty;
  selectedCountryId = state.countryId;
  currentEvent = null;
  currentChoices = [];
  if (elements.eventDialog.open) elements.eventDialog.close();
  if (elements.setup.open) elements.setup.close();
  if (elements.menuDialog.open) elements.menuDialog.close();
  renderEvents();
  render();
  if (Number.isInteger(state.pendingEvent)) {
    state.eventWasPaused = true;
    openEventDialog();
  }
  startTicker();
  persistGame(false);
  showToast("Kayıt yüklendi. Devam etmek için oynat düğmesine bas.");
}

function exportGame() {
  if (!state) return showToast("Dışa aktarmak için önce oyuna başlamalısın.", true);
  const payload = JSON.stringify({ version: 1, savedAt: new Date().toISOString(), state, events, speed }, null, 2);
  const url = URL.createObjectURL(new Blob([payload], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `yeni-ufuklar-kayit-${elements.saveSlot.value}.json`;
  link.click();
  URL.revokeObjectURL(url);
  showToast("Kayıt dosyası dışa aktarıldı.");
}

async function importGame(file) {
  if (!file) return;
  if (file.size > 256_000) return showToast("Dosya 256 KB sınırını aşıyor.", true);
  try {
    const raw = await file.text();
    const saved = JSON.parse(raw);
    if (!globalThis.YeniUfuklarData.validateSave(saved)) {
      return showToast("Dosya geçersiz veya bu oyun sürümüyle uyumsuz.", true);
    }
    writeSave(elements.saveSlot.value, raw);
    loadGame();
    showToast("Kayıt içe aktarıldı.");
  } catch (error) {
    console.error("Kayıt içe aktarılamadı.", error);
    showToast("Dosya okunamadı veya tarayıcı depolamasına yazılamadı.", true);
  } finally {
    elements.importFile.value = "";
  }
}

function showToast(message, isError = false) {
  elements.toast.textContent = message;
  elements.toast.classList.toggle("error", isError);
  elements.toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => elements.toast.classList.remove("show"), 2600);
}

elements.countryPicker.addEventListener("click", (event) => {
  const button = event.target.closest("[data-country]");
  if (button) chooseCountry(button.dataset.country);
});

document.querySelectorAll(".map-marker").forEach((marker) => {
  marker.addEventListener("click", () => {
    if (state) {
      const country = countryById(marker.dataset.country);
      const rival = state.rivals.find((entry) => entry.id === country.id);
      if (country.id === state.countryId) showToast(`${country.shortName} · Başkent: ${country.capital}`);
      else showToast(`${country.shortName} — rakip ülke · ${formatNumber(rival?.score ?? 0)} güç puanı`);
      return;
    }
    chooseCountry(marker.dataset.country);
    if (!elements.setup.open) setDialog(true);
  });
});

document.querySelectorAll(".project-card").forEach((button) => {
  button.addEventListener("click", () => invest(button.dataset.project));
});

elements.startButton.addEventListener("click", startGame);
elements.newGame.addEventListener("click", () => {
  if (elements.menuDialog.open) elements.menuDialog.close();
  setDialog(true);
});
elements.menuButton.addEventListener("click", () => {
  elements.loadButton.disabled = !hasSavedGame();
  elements.saveButton.disabled = !state;
  elements.menuDialog.showModal();
});
elements.menuClose.addEventListener("click", () => elements.menuDialog.close());
document.querySelectorAll("[data-tab]").forEach((tab) => {
  tab.addEventListener("click", () => switchTab(tab.dataset.tab));
});
elements.speed.addEventListener("click", (event) => {
  const button = event.target.closest("[data-speed]");
  if (!button) return;
  setSpeed(button.dataset.speed);
  if (state) {
    startTicker();
    persistGame(false);
  }
});
elements.dialogClose.addEventListener("click", () => setDialog(false));
elements.saveButton.addEventListener("click", () => persistGame(true));
elements.loadButton.addEventListener("click", loadGame);
elements.saveSlot.addEventListener("change", () => { elements.loadButton.disabled = !hasSavedGame(); });
elements.exportButton.addEventListener("click", exportGame);
elements.importButton.addEventListener("click", () => elements.importFile.click());
elements.importFile.addEventListener("change", () => importGame(elements.importFile.files[0]));
// Esc tuşu olay penceresini kapatıp kararı atlatmasın.
elements.eventDialog.addEventListener("cancel", (event) => event.preventDefault());
elements.eventChoices.addEventListener("click", (event) => {
  const button = event.target.closest("[data-choice]");
  if (button) resolveEvent(Number(button.dataset.choice));
});
elements.regionList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-region]");
  if (button) selectRegion(button.dataset.region);
});
elements.researchList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-research]");
  if (button) research(button.dataset.research);
});
elements.diplomacyList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-diplomacy]");
  if (button) conductDiplomacy(button.dataset.diplomacy, button.dataset.action);
});
elements.taxPolicy.addEventListener("click", (event) => {
  const button = event.target.closest("[value]");
  if (!button) return;
  if (!state || state.ended) return showToast("Politika seçmek için önce oyuna başlamalısın.", true);
  const next = fiscalPolicies[button.value] ? button.value : "balanced";
  if (next === state.taxPolicy) return;
  state.taxPolicy = next;
  addEvent("¤", "Ekonomi politikası değişti", fiscalPolicies[state.taxPolicy].description);
  render();
  persistGame(false);
});

elements.pauseButton.addEventListener("click", () => {
  if (!state || state.ended) {
    showToast("Önce yeni bir oyun başlatmalısın.", true);
    return;
  }
  state.paused = !state.paused;
  render();
});

elements.winningScore.textContent = String(WINNING_SCORE);
elements.dayLimit.textContent = String(DAY_LIMIT);
let savedTab = "overview";
try { savedTab = window.localStorage.getItem(TAB_KEY) || "overview"; } catch (error) { /* varsayılan sekme */ }
switchTab(savedTab);
setSpeed("1");
renderCountryPicker();
renderEvents();
render();
const savedGameAvailable = hasSavedGame();
elements.loadButton.disabled = !savedGameAvailable;
elements.saveButton.disabled = true;
setDialog(!savedGameAvailable);
