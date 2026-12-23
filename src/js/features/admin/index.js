/** Administration, boîte à retours, journal d'erreurs, statistiques et version de test. */
import { provide } from "../../bridges/registry.js";
import { drawAdminMenu } from "./admin-menu.js";
import { markBeta } from "./beta.js";
import { sendErrors, startSendingErrors } from "./errors-queue.js";
import { openFeedbackForm } from "./feedback-form.js";
import { startSendingFeedback } from "./feedback-queue.js";
import { mountUsageSetting } from "./usage-setting.js";
import { countScreen, startSendingUsage } from "./usage.js";

provide({
  drawAdminMenu,
  sendErrors,
  openFeedbackForm,
  countUse: countScreen,
});

markBeta();
mountUsageSetting();
startSendingFeedback();
startSendingErrors();
startSendingUsage();
