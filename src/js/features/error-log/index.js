/** Journal d'erreurs : démarre en premier, pour noter aussi les pannes de l'ouverture. */
import { configureErrorLog, startErrorLog } from "../../services/error-log.js";
import { sendErrors } from "../../bridges/usage.js";
import { getActiveTab } from "../../bridges/common.js";

configureErrorLog({ getScreen: getActiveTab, send: sendErrors });
startErrorLog();
