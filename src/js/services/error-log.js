/**
 * Journal d'erreurs : chaque erreur de l'appli attend dans une liste sur l'appareil, puis part vers
 * la table `app_errors` (lue par l'administrateur, vidée au bout de 30 jours).
 */
const STORAGE_KEY = "tc_errq";
const MAX_WAITING = 30;
/** Une panne qui se répète ne doit pas remplir le journal. */
const MAX_PER_LAUNCH = 15;
const SEND_DELAY_MS = 5000;
/** Sans réseau, ou interrompu par la personne : ce ne sont pas des pannes de l'appli. */
const HARMLESS = new RegExp(
  "^Script error\\.?$|ResizeObserver loop|Failed to fetch|Load failed|NetworkError|AbortError|" +
    "The operation was aborted",
  "i",
);

const known = new Set();
let timer = null;
let settings = { getScreen: () => "", send: async () => {} };

/** `getScreen()` : écran affiché ; `send()` envoie la liste d'attente. */
export function configureErrorLog(options) {
  settings = options;
}

export function logError(text, source = "", stack = "") {
  const message = String(text || "").slice(0, 500);
  const key = `${message}|${source}`;
  if (!message || HARMLESS.test(message) || known.has(key)) return;
  known.add(key);
  if (known.size > MAX_PER_LAUNCH) return;
  try {
    const waiting = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    waiting.push({
      msg: message,
      src: String(source || "").slice(0, 300),
      stack: String(stack || "").slice(0, 2000),
      screen: String(settings.getScreen()).slice(0, 40),
      client_at: new Date().toISOString(),
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(waiting.slice(-MAX_WAITING)));
  } catch (error) {
    console.warn("Erreur non gardée", error);
  }
  clearTimeout(timer);
  timer = setTimeout(() => settings.send().catch(() => {}), SEND_DELAY_MS);
}

export function startErrorLog() {
  addEventListener("error", ({ message, filename, lineno, colno, error }) => {
    const file =
      String(filename || "")
        .split("/")
        .pop() || "?";
    logError(message, `${file}:${lineno}:${colno}`, error?.stack);
  });
  addEventListener("unhandledrejection", ({ reason }) => {
    logError(`unhandled: ${reason?.message || String(reason)}`, "", reason?.stack);
  });
}
