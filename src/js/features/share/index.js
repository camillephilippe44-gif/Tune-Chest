/** Exporter un morceau, ou partager des morceaux, des suites, une setlist : liens et QR codes. */
import { provide } from "../../bridges/registry.js";
import { createShareLink, decodeShare, encodeShare } from "./link-code.js";
import { openTuneExport } from "./tune-export.js";
import { openShareWindow } from "./window.js";

provide({
  // Autres écrans, par js/bridges/sharing.js ; liens reçus (js/features/exchange/)
  share: {
    createLink: createShareLink,
    decode: decodeShare,
    encode: encodeShare,
    openShareWindow,
    openTuneExport,
  },
});
