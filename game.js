"use strict";

const DAY_LIMIT = 60;
const WINNING_SCORE = 220;
const TICK_DURATION = 1500;
const SAVE_KEY = "yeni-ufuklar-save-v1";

const difficultySettings = {
  easy: { label: "Kolay", playerIncome: 1.2, rivalGrowth: 0.72 },
  normal: { label: "Normal", playerIncome: 1, rivalGrowth: 1 },
  hard: { label: "Zor", playerIncome: 0.88, rivalGrowth: 1.35 }
};

const countries = [
  { id: "abd", name: "Amerika Birleşik Devletleri", shortName: "ABD", flag: "🇺🇸", capital: "Washington, D.C.", population: "335 milyon", money: 920, energy: 160, food: 175, science: 22, industry: 4, power: 3, farms: 3, labs: 2, stability: 78, tech: 3, x: 27, y: 38 },
  { id: "brezilya", name: "Brezilya", shortName: "Brezilya", flag: "🇧🇷", capital: "Brasília", population: "216 milyon", money: 760, energy: 145, food: 220, science: 16, industry: 3, power: 3, farms: 5, labs: 1, stability: 76, tech: 2, x: 36, y: 69 },
  { id: "almanya", name: "Almanya", shortName: "Almanya", flag: "🇩🇪", capital: "Berlin", population: "84 milyon", money: 850, energy: 155, food: 150, science: 25, industry: 4, power: 3, farms: 2, labs: 3, stability: 84, tech: 3, x: 52, y: 34 },
  { id: "turkiye", name: "Türkiye", shortName: "Türkiye", flag: "🇹🇷", capital: "Ankara", population: "86 milyon", money: 790, energy: 150, food: 170, science: 18, industry: 3, power: 3, farms: 3, labs: 2, stability: 80, tech: 2, x: 57, y: 40 },
  { id: "hindistan", name: "Hindistan", shortName: "Hindistan", flag: "🇮🇳", capital: "Yeni Delhi", population: "1,43 milyar", money: 820, energy: 150, food: 195, science: 21, industry: 3, power: 3, farms: 4, labs: 2, stability: 75, tech: 2, x: 67, y: 52 },
  { id: "japonya", name: "Japonya", shortName: "Japonya", flag: "🇯🇵", capital: "Tokyo", population: "124 milyon", money: 880, energy: 145, food: 145, science: 26, industry: 4, power: 2, farms: 2, labs: 3, stability: 86, tech: 3, x: 78, y: 39 }
];

const projects = {
  industry: {
    name: "Sanayi bölgesi",
    symbol: "↗",
    money: 240,
    energy: 30,
    apply: (state) => { state.industry += 1; }
  },
  power: {
    name: "Enerji santrali",
    symbol: "ϟ",
    money: 180,
    energy: 10,
    apply: (state) => { state.power += 1; }
  },
  farm: {
    name: "Akıllı tarım",
    symbol: "✳",
    money: 160,
    energy: 20,
    apply: (state) => { state.farms += 1; }
  },
  lab: {
    name: "Araştırma merkezi",
    symbol: "⌬",
    money: 280,
    energy: 35,
    apply: (state) => { state.labs += 1; }
  }
};

const researchTopics = [
  { id: "smart-grid", name: "Akıllı şebeke", description: "Enerji üretimini kalıcı olarak %20 artırır.", cost: 45, money: 120, icon: "ϟ", prerequisite: null, effect: "energyMultiplier" },
  { id: "precision-farming", name: "Hassas tarım", description: "Gıda üretimini kalıcı olarak %25 artırır.", cost: 55, money: 140, icon: "✳", prerequisite: null, effect: "foodMultiplier" },
  { id: "automation", name: "Endüstriyel otomasyon", description: "Sanayi gelirini kalıcı olarak %25 artırır.", cost: 75, money: 190, icon: "↗", prerequisite: "smart-grid", effect: "moneyMultiplier" },
  { id: "open-science", name: "Açık bilim ağı", description: "Bilim üretimini kalıcı olarak %30 artırır.", cost: 90, money: 220, icon: "⌬", prerequisite: "precision-farming", effect: "scienceMultiplier" }
];

const regions = [
  { id: "capital", name: "Başkent bölgesi", description: "Yönetim ve hizmetler", icon: "⌂" },
  { id: "north", name: "Kuzey bölgesi", description: "Sanayi ve enerji koridoru", icon: "↗" },
  { id: "south", name: "Güney bölgesi", description: "Tarım ve ticaret merkezi", icon: "✳" }
];

const randomEvents = [
  {
    title: "Kuraklık tehdidi",
    description: "Yağışlar azaldı; tarım bölgeleri sezon sonunda zorlanabilir.",
    choices: [
      { title: "Acil gıda ithalatı", detail: "120 hazine harca, 55 gıda kazan.", effect: { money: -120, food: 55 } },
      { title: "Su tasarrufu programı", detail: "30 enerji harca, istikrarı 4 artır.", effect: { energy: -30, stability: 4 } }
    ]
  },
  {
    title: "Küresel talep artışı",
    description: "Yeni pazarlar ürünlerine ilgi gösteriyor. Bu fırsatı nasıl değerlendireceksin?",
    choices: [
      { title: "Üretimi hızlandır", detail: "80 hazine ve 20 enerji harca, 150 hazine kazan.", effect: { money: 70, energy: -20, stability: 1 } },
      { title: "Bilimsel iş birliğine yönel", detail: "40 hazine harca, 35 bilim kazan.", effect: { money: -40, science: 35 } }
    ]
  },
  {
    title: "Bilim insanlarından teklif",
    description: "Araştırmacılar ulusal laboratuvarlar için yeni bir ortak program öneriyor.",
    choices: [
      { title: "Programı finanse et", detail: "100 hazine harca, 50 bilim kazan.", effect: { money: -100, science: 50, stability: 2 } },
      { title: "Bütçeyi koru", detail: "35 hazine kazan; halkın desteği hafifçe azalır.", effect: { money: 35, stability: -2 } }
    ]
  },
  {
    title: "Ulaşım ağı aksaması",
    description: "Ana ticaret güzergâhındaki aksama kaynak akışını yavaşlatabilir.",
    choices: [
      { title: "Onarım ekipleri gönder", detail: "25 enerji harca, istikrarı 5 artır.", effect: { energy: -25, stability: 5 } },
      { title: "Ticaret akışını yeniden düzenle", detail: "60 hazine harca, 25 gıda ve 20 enerji kazan.", effect: { money: -60, food: 25, energy: 20 } }
    ]
  }
];

const elements = {
  day: document.querySelector("#day-count"),
  mapDate: document.querySelector("#map-date"),
  pauseButton: document.querySelector("#pause-button"),
  pauseIcon: document.querySelector("#pause-icon"),
  saveButton: document.querySelector("#save-button"),
  loadButton: document.querySelector("#load-button"),
  speed: document.querySelector("#speed-select"),
  difficulty: document.querySelector("#difficulty-select"),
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
let saveWarningShown = false;

function countryById(id) {
  return countries.find((country) => country.id === id);
}

function formatNumber(value) {
  return new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 }).format(Math.floor(value));
}

function ratesFor(game) {
  const treaties = game.diplomacy ?? [];
  const incomeMultiplier = game.multipliers?.money ?? 1;
  const energyMultiplier = game.multipliers?.energy ?? 1;
  const foodMultiplier = game.multipliers?.food ?? 1;
  const scienceMultiplier = game.multipliers?.science ?? 1;
  return {
    money: Math.floor((20 + game.industry * 13 + treaties.filter((entry) => entry.trade).length * 5) * incomeMultiplier * (difficultySettings[game.difficulty]?.playerIncome ?? 1)),
    energy: Math.floor((game.power * 9 - game.industry * 2 - game.labs * 2) * energyMultiplier),
    food: Math.floor((game.farms * 8 - 7) * foodMultiplier),
    science: Math.floor((game.labs * 2 + game.tech + treaties.filter((entry) => entry.alliance).length * 3) * scienceMultiplier)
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
      nextDecisionDay: 3 + (index % 3)
      };
      rival.score = scoreFor(rival);
      return rival;
    });
}

function renderCountryPicker() {
  elements.countryPicker.innerHTML = countries.map((country) => `
    <button class="country-option" type="button" data-country="${country.id}" aria-pressed="false">
      <span class="option-flag" aria-hidden="true">${country.flag}</span>
      <span class="option-copy"><strong>${country.shortName}</strong><small>${country.capital}</small></span>
      <span class="option-dot" aria-hidden="true"></span>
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
  elements.startButton.innerHTML = `${country.shortName} ile başla <span aria-hidden="true">→</span>`;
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
    researched: [],
    multipliers: { money: 1, energy: 1, food: 1, science: 1 },
    nextEventDay: 6 + Math.floor(Math.random() * 4),
    paused: false,
    ended: false
  };
  events = [];
  addEvent("✦", `${country.shortName} yönetimi başladı`, "Geleceğini şekillendirecek ilk gün.");
  setDialog(false);
  render();
  persistGame(false);
  startTicker();
  showToast(`${country.flag} ${country.shortName} için yeni bir dönem başlıyor.`);
}

function startTicker() {
  if (ticker) window.clearInterval(ticker);
  ticker = window.setInterval(() => {
    if (!state || state.paused || state.ended) return;
    const speed = Number(elements.speed.value);
    for (let step = 0; step < speed && !state.paused && !state.ended; step += 1) advanceDay();
    render();
    persistGame(false);
  }, TICK_DURATION);
}

function advanceDay() {
  if (!state || state.ended) return;
  state.day += 1;
  const rates = ratesFor(state);
  state.money = Math.max(0, state.money + rates.money);
  state.energy = Math.max(0, Math.min(999, state.energy + rates.energy));
  state.food = Math.max(0, Math.min(999, state.food + rates.food));
  state.science = Math.max(0, Math.min(999, state.science + rates.science));
  advanceRivals();

  if (state.science >= 100) {
    state.science -= 100;
    state.tech += 1;
    addEvent("⌬", "Teknolojik atılım", `Bilim yatırımları teknoloji seviyeni ${state.tech} yaptı.`);
  }

  if (state.food <= 0) {
    state.stability = Math.max(20, state.stability - 2);
    addEvent("!", "Gıda stokları kritik", "Gıda üretimini artırmak istikrarı korur.");
  } else if (state.energy <= 0) {
    state.stability = Math.max(20, state.stability - 1);
    addEvent("ϟ", "Enerji açığı", "Yeni bir santral kurarak açığı kapat.");
  } else if (state.day % 12 === 0) {
    state.stability = Math.min(100, state.stability + 1);
    addEvent("✦", "Ulusal istikrar yükseldi", "Düzenli kaynak akışı halkın güvenini artırıyor.");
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
    rival.money += 20 + rival.industry * 13;
    rival.energy = Math.max(0, Math.min(999, rival.energy + rival.power * 9 - rival.industry * 2 - rival.labs * 2));
    rival.food = Math.max(0, Math.min(999, rival.food + rival.farms * 8 - 7));
    rival.science += rival.labs * 2 + rival.tech;
    if (rival.science >= 100) {
      rival.science -= 100;
      rival.tech += 1;
    }

    if (state.day >= rival.nextDecisionDay) {
      const aiProject = rival.energy < 45
        ? { money: 180, energy: 10, apply: () => { rival.power += 1; } }
        : rival.food < 50
          ? { money: 160, energy: 20, apply: () => { rival.farms += 1; } }
          : rival.industry < rival.labs + 2
            ? { money: 240, energy: 30, apply: () => { rival.industry += 1; } }
            : rival.science < 35
              ? { money: 280, energy: 35, apply: () => { rival.labs += 1; } }
              : { money: 180, energy: 10, apply: () => { rival.power += 1; } };
      if (rival.money >= aiProject.money && rival.energy >= aiProject.energy) {
        rival.money -= aiProject.money;
        rival.energy -= aiProject.energy;
        aiProject.apply();
      }
      rival.nextDecisionDay = state.day + (state.difficulty === "hard" ? 2 : 4);
    }
    rival.score = scoreFor(rival);
  });
}

function triggerRandomEvent() {
  const event = randomEvents[Math.floor(Math.random() * randomEvents.length)];
  currentEvent = event;
  state.eventWasPaused = state.paused;
  state.paused = true;
  state.nextEventDay = state.day + 6 + Math.floor(Math.random() * 4);
  elements.eventTitle.textContent = event.title;
  elements.eventDescription.textContent = event.description;
  elements.eventChoices.innerHTML = event.choices.map((choice, index) => `
    <button class="event-choice" type="button" data-choice="${index}" ${canAffordEffects(choice.effect) ? "" : "disabled"}>
      <strong>${choice.title}</strong><small>${choice.detail}</small>
    </button>
  `).join("");
  elements.eventDialog.showModal();
}

function canAffordEffects(effect) {
  return ["money", "energy", "food", "science"].every((resource) =>
    typeof effect[resource] !== "number" || effect[resource] >= 0 || state[resource] >= Math.abs(effect[resource])
  );
}

function resolveEvent(choiceIndex) {
  if (!state || !currentEvent) return;
  const choice = currentEvent.choices[choiceIndex];
  if (!choice) return;
  const effect = choice.effect;
  if (!canAffordEffects(effect)) return showToast("Bu karar için yeterli kaynak yok.", true);
  for (const resource of ["money", "energy", "food", "science"]) {
    if (typeof effect[resource] === "number") state[resource] = Math.max(0, Math.min(9999, state[resource] + effect[resource]));
  }
  if (typeof effect.stability === "number") state.stability = Math.max(20, Math.min(100, state.stability + effect.stability));
  addEvent("✦", currentEvent.title, choice.title);
  currentEvent = null;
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
  if (state.money < project.money || state.energy < project.energy) {
    const missing = state.money < project.money ? "hazine" : "enerji";
    showToast(`Bu yatırım için yeterli ${missing} yok.`, true);
    return;
  }
  state.money -= project.money;
  state.energy -= project.energy;
  project.apply(state);
  const region = state.regions.find((entry) => entry.id === state.selectedRegion);
  if (region) region.buildings[projectId] += 1;
  state.stability = Math.min(100, state.stability + 1);
  addEvent(project.symbol, `${project.name} tamamlandı`, `${project.money} hazine ve ${project.energy} enerji kullanıldı.`);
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
  state.multipliers[topic.effect.replace("Multiplier", "")] *= topic.effect === "foodMultiplier" ? 1.25 : topic.effect === "scienceMultiplier" ? 1.3 : 1.2;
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
    if (state.energy < 15) return showToast("Ticaret anlaşması için 15 enerji gerekli.", true);
    state.energy -= 15;
    state.money += 80;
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
  addEvent("⇄", `${country.shortName} ile diplomasi`, action === "trade" ? "Ticaret anlaşması yürürlüğe girdi." : action === "pact" ? "Saldırmazlık paktı imzalandı." : "Bilim ortaklığı içeren ittifak kuruldu.");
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
    elements.regionList.innerHTML = '<div class="leaderboard-empty">Bölgeleri yönetmek için ülkeni seç.</div>';
    return;
  }
  elements.regionList.innerHTML = state.regions.map((region) => {
    const count = Object.values(region.buildings).reduce((total, buildings) => total + buildings, 0);
    return `<button type="button" class="region-card${region.id === state.selectedRegion ? " active" : ""}" data-region="${region.id}" aria-pressed="${region.id === state.selectedRegion}">
      <span class="region-symbol" aria-hidden="true">${escapeHtml(regions.find((entry) => entry.id === region.id)?.icon ?? "⌖")}</span>
      <span><strong>${escapeHtml(region.name)}</strong><small>${escapeHtml(region.description)}</small></span>
      <span class="region-buildings">${count} yatırım</span>
    </button>`;
  }).join("");
  const selected = state.regions.find((region) => region.id === state.selectedRegion);
  elements.regionSelection.innerHTML = `Seçili bölge: <strong>${selected?.name ?? "Başkent bölgesi"}</strong>`;
}

function renderResearch() {
  if (!state) {
    elements.researchList.innerHTML = '<div class="leaderboard-empty">Araştırmalar oyuna başladıktan sonra açılır.</div>';
    elements.researchLevel.textContent = "SEVİYE 0";
    return;
  }
  elements.researchLevel.textContent = `SEVİYE ${state.researched.length}/${researchTopics.length}`;
  elements.researchList.innerHTML = researchTopics.map((topic) => {
    const complete = state.researched.includes(topic.id);
    const unlocked = !topic.prerequisite || state.researched.includes(topic.prerequisite);
    const affordable = state.science >= topic.cost && state.money >= topic.money;
    return `<div class="research-card${complete ? " complete" : ""}">
      <span class="research-icon" aria-hidden="true">${topic.icon}</span>
      <span><strong>${topic.name}</strong><small>${topic.description} · ${topic.cost} bilim / ¤ ${topic.money}</small></span>
      <button type="button" data-research="${topic.id}" ${complete || !unlocked || !affordable || state.ended ? "disabled" : ""}>${complete ? "Tamam" : unlocked ? "Araştır" : "Kilitli"}</button>
    </div>`;
  }).join("");
}

function renderDiplomacy() {
  if (!state) {
    elements.diplomacyList.innerHTML = '<div class="leaderboard-empty">Diplomasi için önce ülkeni seç.</div>';
    return;
  }
  elements.diplomacyList.innerHTML = state.diplomacy.map((relation) => {
    const country = countryById(relation.countryId);
    const status = relation.alliance ? "İttifak" : relation.pact ? "Saldırmazlık paktı" : relation.trade ? "Ticaret ortağı" : "Bağımsız ilişki";
    return `<article class="diplomacy-card">
      <span class="diplomacy-icon" aria-hidden="true">${country.flag}</span>
      <span><strong>${country.shortName} <small>· ${relation.relation}/100</small></strong><small class="diplomacy-status">${status}</small></span>
      <div class="diplomacy-actions">
        <button type="button" data-diplomacy="${country.id}" data-action="trade" ${relation.trade || state.energy < 15 || state.ended ? "disabled" : ""}>${relation.trade ? "Ticaret ✓" : "Ticaret"}</button>
        <button type="button" data-diplomacy="${country.id}" data-action="pact" ${relation.pact || state.money < 100 || state.ended ? "disabled" : ""}>${relation.pact ? "Pakt ✓" : "Pakt"}</button>
        <button type="button" data-diplomacy="${country.id}" data-action="alliance" ${relation.alliance || !relation.pact || relation.relation < 30 || state.money < 180 || state.science < 20 || state.ended ? "disabled" : ""}>${relation.alliance ? "İttifak ✓" : "İttifak"}</button>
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
    elements.eventList.innerHTML = '<div class="empty-event"><span class="event-symbol">✦</span><span>Ülkeni seç ve ilk kararını ver.</span></div>';
    return;
  }
  elements.eventList.innerHTML = events.slice(0, 3).map((event) => `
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
  elements.mapCardFlag.textContent = country.flag;
  elements.mapCardName.textContent = country.name;
  elements.mapCardDetail.textContent = `${country.capital} · Başkent`;
  elements.mapCard.hidden = false;
  elements.mapDate.textContent = `GÜN ${String(state.day).padStart(2, "0")}`;
  elements.countryPill.hidden = false;
  elements.countryFlag.textContent = country.flag;
  elements.countryName.textContent = country.shortName;
  elements.countryCapital.textContent = country.capital;
}

function renderLeaderboard() {
  const ranking = getRanking();
  elements.leaderboard.innerHTML = ranking.map((entry, index) => `
    <div class="leader-row${entry.isPlayer ? " is-player" : ""}">
      <span class="leader-rank">${String(index + 1).padStart(2, "0")}</span>
      <span class="leader-flag" aria-hidden="true">${entry.flag}</span>
      <span class="leader-country">${entry.name}${entry.isPlayer ? " · SEN" : ""}</span>
      <strong class="leader-score">${formatNumber(entry.score)}</strong>
    </div>
  `).join("");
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
  elements.mapDate.textContent = `GÜN ${String(state.day).padStart(2, "0")}`;
  elements.pauseIcon.textContent = state.paused ? "▶" : "Ⅱ";
  elements.pauseButton.setAttribute("aria-label", state.paused ? "Oyuna devam et" : "Oyunu duraklat");
  elements.pauseButton.title = state.paused ? "Devam et" : "Duraklat";
  elements.status.classList.toggle("live", !state.paused && !state.ended);
  elements.status.innerHTML = `<i></i> ${state.ended ? "DÖNEM BİTTİ" : state.paused ? "DURAKLATILDI" : "CANLI"}`;
  elements.profileFlag.textContent = country.flag;
  elements.profileCountry.textContent = country.shortName;
  elements.profileCapital.textContent = country.capital;
  elements.population.textContent = country.population;
  elements.stability.textContent = `${state.stability}%`;
  elements.stabilityMeter.style.width = `${state.stability}%`;
  elements.tech.textContent = `Seviye ${state.tech} · ${state.labs} araştırma merkezi`;
  elements.score.textContent = formatNumber(score);
  elements.goalProgress.style.width = `${Math.min(100, score / WINNING_SCORE * 100)}%`;
  setResource("money", state.money, rates.money, 1800);
  setResource("energy", state.energy, rates.energy, 350);
  setResource("food", state.food, rates.food, 350);
  setResource("science", state.science, rates.science, 350);
  renderMap(country);
  renderLeaderboard();
  renderRegions();
  renderResearch();
  renderDiplomacy();
  elements.saveButton.disabled = false;
  elements.loadButton.disabled = !hasSavedGame();
  document.querySelectorAll(".project-card").forEach((button) => {
    const project = projects[button.dataset.project];
    button.disabled = state.ended || state.money < project.money || state.energy < project.energy;
  });
}

function hasSavedGame() {
  try {
    return Boolean(window.localStorage.getItem(SAVE_KEY));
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
    window.localStorage.setItem(SAVE_KEY, JSON.stringify({
      version: 1,
      savedAt: new Date().toISOString(),
      state,
      events,
      speed: elements.speed.value
    }));
    saveWarningShown = false;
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
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return showToast("Bu cihazda kayıtlı oyun bulunamadı.", true);
    saved = JSON.parse(raw);
  } catch (error) {
    console.error("Kayıt okunamadı.", error);
    return showToast("Kayıt dosyası okunamadı veya bozulmuş.", true);
  }
  const game = saved?.state;
  const validGame = saved?.version === 1 &&
    game && countryById(game.countryId) &&
    ["money", "energy", "food", "science", "day", "stability"].every((key) => Number.isFinite(game[key])) &&
    difficultySettings[game.difficulty] &&
    Array.isArray(game.rivals) && Array.isArray(game.diplomacy) &&
    Array.isArray(game.regions) && Array.isArray(game.researched) &&
    game.multipliers && Array.isArray(saved.events);
  if (!validGame) return showToast("Kayıt uyumsuz veya bozuk; yeni oyun başlat.", true);

  state = game;
  state.paused = true;
  events = saved.events.filter((event) =>
    event && typeof event.symbol === "string" &&
    typeof event.title === "string" && typeof event.detail === "string" &&
    Number.isFinite(event.day)
  ).slice(0, 4);
  elements.speed.value = ["1", "2", "4"].includes(saved.speed) ? saved.speed : "1";
  elements.difficulty.value = state.difficulty;
  selectedCountryId = state.countryId;
  currentEvent = null;
  if (elements.eventDialog.open) elements.eventDialog.close();
  if (elements.setup.open) elements.setup.close();
  renderEvents();
  render();
  startTicker();
  persistGame(false);
  showToast("Kayıt yüklendi. Devam etmek için oynat düğmesine bas.");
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
      if (country.id === state.countryId) showToast(`${country.flag} Başkent: ${country.capital}`);
      else showToast(`${country.flag} ${country.shortName} — rakip ülke`);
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
elements.newGame.addEventListener("click", () => setDialog(true));
elements.dialogClose.addEventListener("click", () => setDialog(false));
elements.saveButton.addEventListener("click", () => persistGame(true));
elements.loadButton.addEventListener("click", loadGame);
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
elements.pauseButton.addEventListener("click", () => {
  if (!state || state.ended) {
    showToast("Önce yeni bir oyun başlatmalısın.", true);
    return;
  }
  state.paused = !state.paused;
  render();
});

renderCountryPicker();
renderEvents();
render();
elements.loadButton.disabled = !hasSavedGame();
elements.saveButton.disabled = true;
setDialog(true);
