/** Administration, boîte à retours, journal d'erreurs, statistiques et version de test. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { drawAdminMenu } from "./admin-menu.js";
import { IS_BETA, markBeta } from "./beta.js";
import { sendErrors, startSendingErrors } from "./errors-queue.js";
import { openFeedbackForm } from "./feedback-form.js";
import { startSendingFeedback } from "./feedback-queue.js";
import { mountUsageSetting } from "./usage-setting.js";
import { countScreen, startSendingUsage } from "./usage.js";

// Anciens noms, utilisés par js/legacy/, js/features/grids/ et js/features/diagrams/.
exposeToLegacy({
  BETA: IS_BETA,
  admBox: drawAdminMenu,
  errFlush: sendErrors,
  fbOpen: openFeedbackForm,
  useTick: countScreen,
});

markBeta();
mountUsageSetting();
startSendingFeedback();
startSendingErrors();
startSendingUsage();
