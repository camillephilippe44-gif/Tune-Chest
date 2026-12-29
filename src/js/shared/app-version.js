/** Version écrite dans la page d'accueil par tools/build.mjs : `APPV="tc-v…",APPL="6.9 β…"`. */

import { readAppPath } from "./apps.js";

/** La page est la version de test : son adresse contient /beta/. */
export const isTestVersion = () => readAppPath(location.pathname).isTest;

/** Code de version, comme `tc-v610` ; vide si la page n'en annonce pas. */
export const readVersion = (text) => /APPV="(tc-v\d+)"/.exec(text || "")?.[1] || "";

/** Numéro affiché, comme « 6.9 β30 » ; vide si la page n'en annonce pas. */
export const readLabel = (text) => /APPL="([^"]+)"/.exec(text || "")?.[1] || "";
