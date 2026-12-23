/** Partager des morceaux, des suites ou une setlist : fenêtre « 📤 Partager », liens et QR codes. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { createShareLink, decodeShare, encodeShare } from "./link-code.js";
import { openShareWindow } from "./window.js";

exposeToLegacy({
  // Autres écrans, par js/shared/legacy-sharing.js ; liens reçus (js/legacy/03-echanges-ceili.js)
  Share: { createLink: createShareLink, decode: decodeShare, encode: encodeShare, openShareWindow },
});
