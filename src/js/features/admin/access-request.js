/** Demande d'accès à Band ou Teach : elle arrive dans la boîte à retours de l'administrateur. */
import { fetchMyPseudo } from "../../bridges/sharing.js";
import { getFullVersionLabel } from "./beta.js";
import { describeDevice } from "./device.js";
import { OTHER } from "./feedback-format.js";
import { keepForLater, sendFeedback } from "./feedback-queue.js";

export async function requestAccess(appName) {
  const pseudo = await fetchMyPseudo().catch(() => "");
  const request = {
    kind: OTHER,
    body: `🔑 Demande d’accès à ${appName}. À ouvrir dans Modération.`,
    name: pseudo || null,
    app_version: getFullVersionLabel(),
    device: describeDevice(),
  };
  try {
    await sendFeedback(request);
  } catch (error) {
    console.warn("Demande gardée pour plus tard", error);
    keepForLater(request);
  }
}
