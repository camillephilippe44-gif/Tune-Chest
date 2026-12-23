/** Journal d'erreurs : démarre en premier, pour noter aussi les pannes de l'ouverture. */
import { configureErrorLog, startErrorLog } from "../../services/error-log.js";
import { sendErrors } from "../../shared/legacy-usage.js";
import { getActiveTab } from "../../shared/legacy.js";

configureErrorLog({ getScreen: getActiveTab, send: sendErrors });
startErrorLog();
