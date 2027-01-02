/** Ce que le céilí prête aux autres écrans (js/features/ceilidh/). */
import { app } from "./registry.js";
import { BAND, getCurrentApp } from "../shared/apps.js";

/** Carte « Céilí » de l'onglet Live ; rien hors de Band, ou sans programme. */
export const createCeilidhLauncher = () =>
  getCurrentApp() === BAND ? app.createCeilidhLauncher() : "";
/** L'onglet Céilí montrera ce répertoire de groupe. */
export const showCeilidhRepertoire = (shared) => app.showCeilidhRepertoire(shared);
/** Programmes à réviser, sous la forme de setlists, le plus récent d'abord. */
export const listCeilidhSetlists = () => app.listCeilidhSetlists();
