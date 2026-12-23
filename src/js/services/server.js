/** Appels au serveur, et messages d'erreur lisibles. */
import { getToken } from "./account.js";
import { SERVER_KEY, SERVER_URL } from "./server-address.js";

/** Appelle le serveur avec le compte de la personne. Rend la réponse, ou échoue avec une erreur. */
export async function requestServer(path, options = {}) {
  const token = await getToken();
  if (!token) {
    throw Object.assign(new Error("Session expirée : reconnecte-toi."), { auth: true });
  }
  return send(path, options, { Authorization: `Bearer ${token}` });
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
  const response = await fetch(SERVER_URL + path, { ...options, headers });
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
  if (isOffline(message)) return "Pas de connexion internet.";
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
