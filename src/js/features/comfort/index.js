/** Petits conforts communs à tous les écrans. */
import { addClearButtons } from "./clear-buttons.js";
import { closeKeyboardOnTap } from "./close-keyboard.js";
import { preventFieldZoom } from "./field-zoom.js";
import { replayLostTaps } from "./lost-taps.js";
import { keepOpenedRowInPlace } from "./row-anchor.js";
import { guardFieldsFromPen } from "./pen-guard.js";
import { stopWhenHidden } from "./stop-when-hidden.js";
import { setUpTwoColumns } from "./two-columns.js";
import { keepViewportSettled, noticePen } from "./viewport.js";

preventFieldZoom();
replayLostTaps();
keepOpenedRowInPlace();
stopWhenHidden();
keepViewportSettled();
guardFieldsFromPen();
noticePen();
setUpTwoColumns();
addClearButtons();
closeKeyboardOnTap();
