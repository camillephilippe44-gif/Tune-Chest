/** Sessions et concerts : agenda, carte, page d'une session, répertoires. */
import { provide } from "../../bridges/registry.js";
import { isSignedIn } from "../../bridges/common.js";
import { showAgenda } from "./agenda/screen.js";
import { showCommonTunes } from "./common/screen.js";
import { pickMusician } from "./musician-picker.js";
import { showSessionPage } from "./page/screen.js";
import { showRepertoire } from "./repertoire/screen.js";
import { agenda, common, forgetSessions, official } from "./state.js";

const showSessions = () =>
  agenda.session && isSignedIn() ? showSessionPage() : showAgenda(showSessions);

provide({
  // Appelés par js/bridges/screens.js : onglets « agd », « ses » et « off ».
  showSessionsScreen: showSessions,
  showCommonTunesScreen: () =>
    common.session && isSignedIn() ? showCommonTunes() : showSessions(),
  showOfficialRepertoireScreen: () =>
    official.session && isSignedIn() ? showRepertoire() : showSessions(),
  // Utilisé par les messages (js/bridges/messages.js).
  pickMusician,
  // Appelé par js/bridges/account.js.
  forgetSessions,
});
