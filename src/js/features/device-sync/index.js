/** Synchro du catalogue entre les appareils d'un même compte. */
import { onCatalogueSaved } from "../../services/catalogue.js";
import { exposeToLegacy } from "../../shared/legacy.js";
import { declareDeletions, writeBase } from "./base.js";
import { enableSync } from "./enable.js";
import { redrawIfWaiting, startDelayedRedraw } from "./redraw.js";
import { isSyncOn, isSyncPlanned, scheduleSync, syncNow } from "./sync.js";

const START_DELAY_MS = 2000;
const PERIOD_MS = 60000;

onCatalogueSaved(scheduleSync);

exposeToLegacy({
  // Autres écrans, par js/shared/legacy-account.js, legacy-grids.js et legacy-tune.js
  DeviceSync: {
    declareDeletions,
    enable: enableSync,
    forgetBase: () => writeBase(null),
    isOn: isSyncOn,
    schedule: scheduleSync,
    syncNow: () => syncNow(),
  },
});

setTimeout(syncNow, START_DELAY_MS);
setInterval(() => {
  if (!document.hidden) syncNow();
}, PERIOD_MS);
document.addEventListener("visibilitychange", () => {
  if (!isSyncOn()) return;
  if (!document.hidden) {
    syncNow();
    redrawIfWaiting();
  } else if (isSyncPlanned()) syncNow();
});
startDelayedRedraw();
