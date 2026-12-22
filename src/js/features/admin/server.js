/** Envois au serveur qui marchent avec ou sans compte (retours, erreurs, statistiques). */
import { isSignedIn, requestServer } from "../../shared/legacy.js";
import { requestAnonymously } from "../../shared/legacy-account.js";

/** Envoie au nom de la personne si elle est connectée ; sinon, ou si sa session a expiré, sans nom. */
export async function sendAnyway(path, data) {
  const options = {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(data),
  };
  if (isSignedIn()) {
    try {
      return await requestServer(path, options);
    } catch (error) {
      if (!error.auth && error.status !== 401) throw error;
    }
  }
  return requestAnonymously(path, options);
}

/** Vrai si la table ou la fonction `name` n'a pas été créée sur le serveur. */
export const isMissingFromServer = ({ status, message = "" }, name) =>
  status === 404 || message.includes(name) || /PGRST20[25]|relation/i.test(message);
