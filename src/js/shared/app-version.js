/** Version écrite dans la page d'accueil par tools/build.mjs : `APPV="tc-v…",APPL="6.9 β…"`. */

/** La page est la version de test : son adresse se termine par /beta/. */
export const isTestVersion = () => /\/beta\/(index\.html)?$/.test(location.pathname);

/** Code de version, comme `tc-v610` ; vide si la page n'en annonce pas. */
export const readVersion = (text) => /APPV="(tc-v\d+)"/.exec(text || "")?.[1] || "";

/** Numéro affiché, comme « 6.9 β30 » ; vide si la page n'en annonce pas. */
export const readLabel = (text) => /APPL="([^"]+)"/.exec(text || "")?.[1] || "";
