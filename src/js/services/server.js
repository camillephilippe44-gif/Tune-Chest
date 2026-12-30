/** Appels au serveur, et messages d'erreur lisibles. */
import { getToken } from "./account.js";
import { SERVER_KEY, SERVER_URL } from "./server-address.js";

/** Réseau présent mais trop faible : on renonce, plutôt que d'attendre sans fin. */
const READ_TIMEOUT_MS = 15000;
/** Un envoi peut être lourd. */
const WRITE_TIMEOUT_MS = 120000;
const TIMEOUT = "TimeoutError";
/** Selon le navigateur, une attente trop longue porte l'un ou l'autre nom. */
const INTERRUPTIONS = [TIMEOUT, "AbortError"];

/** Appelle le serveur avec le compte de la personne. Rend la réponse, ou échoue avec une erreur. */
export async function requestServer(path, options = {}) {
  const token = await waitForToken();
  if (!token) {
    throw Object.assign(new Error("Session expirée : reconnecte-toi."), { auth: true });
  }
  return send(path, options, { Authorization: `Bearer ${token}` });
}

/** Le renouvellement du jeton continue même si on ne l'attend plus : l'interrompre le perdrait. */
function waitForToken() {
  let timer;
  const tooLate = new Promise((resolve, reject) => {
    const error = new DOMException("Trop lent", TIMEOUT);
    timer = setTimeout(() => reject(error), READ_TIMEOUT_MS);
  });
  return Promise.race([getToken(), tooLate]).finally(() => clearTimeout(timer));
}

/** Appelle le serveur sans compte. */
export const requestAnonymously = (path, options = {}) => send(path, options);

async function send(path, options, access) {
  const headers = {
    apikey: SERVER_KEY,
    "Content-Type": "application/json",
    ...options.headers,
    ...access,
  };
  const isReading = !options.method || options.method === "GET";
  const signal = AbortSignal.timeout(isReading ? READ_TIMEOUT_MS : WRITE_TIMEOUT_MS);
  const response = await fetch(SERVER_URL + path, { signal, ...options, headers });
  const content = parseContent(await response.text());
  if (response.ok) return content;
  const message = content?.msg || content?.message || content?.error_description || content?.error;
  throw Object.assign(new Error(message || `Erreur ${response.status}`), {
    status: response.status,
    code: content?.error_code || content?.code,
  });
}

function parseContent(text) {
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

/** Le réseau a manqué, et non le serveur. */
const isOffline = (message) =>
  !navigator.onLine || /Failed to fetch|NetworkError|Load failed/i.test(message);

export function describeError(error) {
  const message = String(error?.message || error || "");
  if (INTERRUPTIONS.includes(error?.name) || isOffline(message))
    return "Pas de connexion internet.";
  if (error?.status === 429 || /rate limit|too many/i.test(message)) {
    return "Trop de demandes : réessaie dans quelques minutes.";
  }
  if (/sending|smtp|email.*(send|deliver)/i.test(message)) {
    return "Envoi du code impossible pour le moment. Préviens l’administrateur de l’appli.";
  }
  if (/expired|invalid|otp/i.test(message)) {
    return "Code incorrect ou expiré : vérifie-le ou demande un nouveau code.";
  }
  return message;
}
