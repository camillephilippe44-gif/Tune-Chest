/** Petits conforts communs à tous les écrans. */
import { preventFieldZoom } from "./field-zoom.js";
import { replayLostTaps } from "./lost-taps.js";
import { keepOpenedRowInPlace } from "./row-anchor.js";

preventFieldZoom();
replayLostTaps();
keepOpenedRowInPlace();
