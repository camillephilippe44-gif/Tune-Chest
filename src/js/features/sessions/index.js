/** Sessions et concerts : agenda, carte, page d'une session, répertoires. */
import { exposeToLegacy, isSignedIn } from "../../shared/legacy.js";
import { showAgenda } from "./agenda/screen.js";
import { showCommonTunes } from "./common/screen.js";
import { pickMusician } from "./musician-picker.js";
import { showSessionPage } from "./page/screen.js";
import { showRepertoire } from "./repertoire/screen.js";
import { agenda, common, forgetSessions, official } from "./state.js";

const showSessions = () =>
  agenda.session && isSignedIn() ? showSessionPage() : showAgenda(showSessions);

exposeToLegacy({
  // Appelés par show() (js/legacy/07-catalogue.js) : onglets « agd », « ses » et « off ».
  vAgd: showSessions,
  vSes: () => (common.session && isSignedIn() ? showCommonTunes() : showSessions()),
  vOff: () => (official.session && isSignedIn() ? showRepertoire() : showSessions()),
  // Utilisé par les messages (js/shared/legacy-messages.js).
  pickMusician,
  // Appelé par js/shared/legacy-account.js.
  forgetSessions,
});
