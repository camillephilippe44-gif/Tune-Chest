/** Petits conforts communs à tous les écrans. */
import { preventFieldZoom } from "./field-zoom.js";
import { replayLostTaps } from "./lost-taps.js";
import { keepOpenedRowInPlace } from "./row-anchor.js";
import { stopWhenHidden } from "./stop-when-hidden.js";

preventFieldZoom();
replayLostTaps();
keepOpenedRowInPlace();
stopWhenHidden();
