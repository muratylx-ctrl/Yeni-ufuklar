"use strict";

(function (global) {
  const data = global.YeniUfuklarData || (global.YeniUfuklarData = {});
  const numeric = (value) => Number.isFinite(value);
  const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

  function validateSave(saved) {
    if (!isRecord(saved) || saved.version !== 1 || !Array.isArray(saved.events)) return false;
    const state = saved.state;
    if (!isRecord(state) || !data.countries?.some((country) => country.id === state.countryId)) return false;
    if (!data.config?.difficultySettings?.[state.difficulty]) return false;

    const numericFields = ["day", "money", "energy", "food", "science", "stability", "industry", "power", "farms", "labs", "tech"];
    if (!numericFields.every((key) => numeric(state[key]) && state[key] >= 0)) return false;
    if (state.day < 1 || state.day > data.config.DAY_LIMIT || state.stability > 100) return false;

    if (!Array.isArray(state.rivals) || !Array.isArray(state.diplomacy) ||
        !Array.isArray(state.regions) || !Array.isArray(state.researched) ||
        !isRecord(state.multipliers)) return false;

    const resourceKeys = ["money", "energy", "food", "science"];
    if (!resourceKeys.every((key) => numeric(state.multipliers[key]) && state.multipliers[key] > 0)) return false;

    const countryIds = new Set(data.countries.map((country) => country.id));
    if (state.rivals.some((rival) => !isRecord(rival) ||
        !countryIds.has(rival.id) || rival.id === state.countryId ||
        !["money", "energy", "food", "science", "industry", "power", "farms", "labs", "tech", "stability", "score", "growth", "nextDecisionDay"]
          .every((key) => numeric(rival[key]) && rival[key] >= 0))) return false;

    if (state.diplomacy.some((relation) => !isRecord(relation) ||
        !countryIds.has(relation.countryId) || relation.countryId === state.countryId ||
        !numeric(relation.relation) || relation.relation < 0 || relation.relation > 100 ||
        !["trade", "pact", "alliance"].every((key) => typeof relation[key] === "boolean"))) return false;

    const regionIds = new Set(data.regions.map((region) => region.id));
    if (state.regions.some((region) => !isRecord(region) || !regionIds.has(region.id) ||
        !isRecord(region.buildings) ||
        !["industry", "power", "farm", "lab"].every((key) => numeric(region.buildings[key]) && region.buildings[key] >= 0))) return false;
    if (state.selectedRegion !== undefined && !state.regions.some((region) => region.id === state.selectedRegion)) return false;

    const researchIds = new Set(data.researchTopics.map((topic) => topic.id));
    if (state.researched.some((id) => typeof id !== "string" || !researchIds.has(id)) ||
        new Set(state.researched).size !== state.researched.length) return false;

    if (saved.events.some((event) => !isRecord(event) ||
        typeof event.symbol !== "string" || typeof event.title !== "string" ||
        typeof event.detail !== "string" || !numeric(event.day) || event.day < 1)) return false;
    if (saved.speed !== undefined && !["1", "2", "4"].includes(saved.speed)) return false;
    return true;
  }

  data.validateSave = validateSave;
})(globalThis);
