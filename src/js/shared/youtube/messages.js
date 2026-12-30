/** Messages échangés avec le lecteur YouTube montré dans la page. Calcul pur. */

const CHANNEL = { id: 1, channel: "widget" };
const PLAYING = 1;
const STOPPED = [0, 2];

/** À répéter jusqu'à la première réponse : le lecteur n'écoute qu'une fois chargé. */
export const LISTEN = JSON.stringify({ event: "listening", ...CHANNEL });
export const createCommand = (func, args = []) =>
  JSON.stringify({ event: "command", func, args, ...CHANNEL });

export const isYoutubeOrigin = (origin) =>
  /^https:\/\/(www\.)?youtube(-nocookie)?\.com$/.test(origin);

/** Rend « playing », « stopped », « refused », ou « ready » pour tout autre message du lecteur. */
export function readMessage(data) {
  let message;
  try {
    message = JSON.parse(data);
  } catch {
    return null;
  }
  if (!message?.event) return null;
  if (message.event === "onError") return "refused";
  const state = message.event === "onStateChange" ? message.info : message.info?.playerState;
  if (state === PLAYING) return "playing";
  return STOPPED.includes(state) ? "stopped" : "ready";
}

/** Ce que le lecteur dit de la vidéo (`currentTime`…), ou `{}`. */
export function readInfo(data) {
  try {
    const { info } = JSON.parse(data);
    return typeof info === "object" && info ? info : {};
  } catch {
    return {};
  }
}
