/** Ce que le céilí prête aux autres écrans (js/features/ceilidh/). */
import { app } from "./registry.js";
import { BAND, getCurrentApp } from "../shared/apps.js";

/** Carte « Céilí » de l'onglet Live ; rien hors de Band, ou sans programme. */
export const createCeilidhLauncher = () =>
  getCurrentApp() === BAND ? app.createCeilidhLauncher() : "";
