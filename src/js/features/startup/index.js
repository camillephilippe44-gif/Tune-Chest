/** Démarrage : dernier fichier chargé, il affiche le premier écran. */
import { refreshAdminMenu } from "../../bridges/account.js";
import { setOpenTuneId } from "../../bridges/catalog.js";
import { applyMeters, showLanguage } from "../../bridges/startup.js";
import { countPublishedTunes, countRenamedReels } from "../../services/catalogue.js";
import { openTab, toast } from "../../bridges/common.js";
import { restorePlace, savePlaceOnExit } from "./last-place.js";
import { openTestAccess } from "./test-access.js";

const FIRST_TAB = "cat";
const ANNOUNCEMENT_DELAY_MS = 1500;

refreshAdminMenu();
applyMeters();
showLanguage();
restorePlace(showFirstScreen);
savePlaceOnExit();
openTestAccess();
if (countRenamedReels()) setTimeout(announceRenamedReels, ANNOUNCEMENT_DELAY_MS);
if (countPublishedTunes()) setTimeout(announcePublishedTunes, ANNOUNCEMENT_DELAY_MS);

/** Un écran qui échoue ne doit pas empêcher l'appli de s'ouvrir. */
function showFirstScreen(tab = FIRST_TAB) {
  try {
    openTab(tab);
  } catch (error) {
    console.error(error);
    setOpenTuneId(null);
    openTab(FIRST_TAB);
  }
}

/** Mise à niveau d'un ancien catalogue : les reels de 16 mesures ont leur propre rythme. */
function announceRenamedReels() {
  const count = countRenamedReels();
  const s = count > 1 ? "s" : "";
  toast("🎵 Single reels", `${count} reel${s} en 16 mesures renommé${s} « single reel »`);
}

/** Anciennes suites visibles dont des morceaux étaient restés privés. */
function announcePublishedTunes() {
  const count = countPublishedTunes();
  const title =
    count > 1 ? `${count} morceaux privés rendus visibles` : "1 morceau privé rendu visible";
  toast(`🌍 ${title}`, "Dans une suite visible par les autres musiciens");
}
