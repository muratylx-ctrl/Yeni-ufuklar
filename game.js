"use strict";

const DAY_LIMIT = 60;
const WINNING_SCORE = 220;
const TICK_DURATION = 1500;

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

const elements = {
  day: document.querySelector("#day-count"),
  mapDate: document.querySelector("#map-date"),
  pauseButton: document.querySelector("#pause-button"),
  pauseIcon: document.querySelector("#pause-icon"),
  speed: document.querySelector("#speed-select"),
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
  toast: document.querySelector("#toast"),
  setup: document.querySelector("#setup-dialog"),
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

function countryById(id) {
  return countries.find((country) => country.id === id);
}

function formatNumber(value) {
  return new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 }).format(Math.floor(value));
}

function ratesFor(game) {
  return {
    money: 20 + game.industry * 13,
    energy: game.power * 9 - game.industry * 2 - game.labs * 2,
    food: game.farms * 8 - 7,
    science: game.labs * 2 + game.tech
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

function createRivals(playerId) {
  return countries
    .filter((country) => country.id !== playerId)
    .map((country, index) => ({
      id: country.id,
      name: country.shortName,
      flag: country.flag,
      score: Math.floor(
        country.industry * 10 +
        country.power * 7 +
        country.farms * 5 +
        country.tech * 12 +
        country.labs * 7 +
        country.science * 0.3 +
        country.money * 0.01 +
        country.stability * 0.1
      ),
      growth: 1.05 + (index % 3) * 0.2
    }));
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
    rivals: createRivals(country.id),
    paused: false,
    ended: false
  };
  events = [];
  addEvent("✦", `${country.shortName} yönetimi başladı`, "Geleceğini şekillendirecek ilk gün.");
  setDialog(false);
  render();
  startTicker();
  showToast(`${country.flag} ${country.shortName} için yeni bir dönem başlıyor.`);
}

function startTicker() {
  if (ticker) window.clearInterval(ticker);
  ticker = window.setInterval(() => {
    if (!state || state.paused || state.ended) return;
    const speed = Number(elements.speed.value);
    for (let step = 0; step < speed; step += 1) advanceDay();
    render();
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
  state.rivals.forEach((rival) => { rival.score += rival.growth; });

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
  state.stability = Math.min(100, state.stability + 1);
  addEvent(project.symbol, `${project.name} tamamlandı`, `${project.money} hazine ve ${project.energy} enerji kullanıldı.`);
  render();
  showToast(`${project.name} yatırımı üretime başladı.`);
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
      <span class="event-type" aria-hidden="true">${event.symbol}</span>
      <span><strong>${event.title}</strong><small>${event.detail}</small></span>
      <time>GÜN ${String(event.day).padStart(2, "0")}</time>
    </div>
  `).join("");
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
  if (!state) return;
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
  document.querySelectorAll(".project-card").forEach((button) => {
    const project = projects[button.dataset.project];
    button.disabled = state.ended || state.money < project.money || state.energy < project.energy;
  });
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
setDialog(true);
