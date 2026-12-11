"use strict";

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("yeniUfuklarStorage", Object.freeze({
  save(slot, payload) {
    return ipcRenderer.sendSync("game-save", String(slot), payload);
  },
  load(slot) {
    return ipcRenderer.sendSync("game-load", String(slot));
  }
}));
