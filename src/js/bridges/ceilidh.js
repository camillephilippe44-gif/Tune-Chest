/** Ce que le céilí prête aux autres écrans (js/features/ceilidh/). */
import { app } from "./registry.js";
import { BAND, getCurrentApp } from "../shared/apps.js";
import { isTester } from "./roles.js";

/** Carte « Céilí » de l'onglet Live ; rien sans programme, ou si l'on n'est pas testeur de Band. */
export const createCeilidhLauncher = () =>
  isTester() && getCurrentApp() === BAND ? app.createCeilidhLauncher() : "";
