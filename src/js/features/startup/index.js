/** Démarrage : dernier fichier chargé, il affiche le premier écran. */
import { refreshAdminMenu } from "../../shared/legacy-account.js";
import { setOpenTuneId } from "../../shared/legacy-catalog.js";
import { applyMeters, showLanguage } from "../../shared/legacy-startup.js";
import { countRenamedReels } from "../../services/catalogue.js";
import { openTab, toast } from "../../shared/legacy.js";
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
