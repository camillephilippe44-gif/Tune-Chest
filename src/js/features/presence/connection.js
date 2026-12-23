/** Liaison en temps réel avec Supabase (canal « tc-online », protocole Phoenix). */
import { getRealtimeUrl, isPresenceShared } from "../../shared/legacy-account.js";
import { getMyId } from "../../shared/legacy.js";
import { replaceOnline, showOnline, updateOnline } from "./online-list.js";

const TOPIC = "realtime:tc-online";
const JOIN_REF = "1";
const HEARTBEAT_MS = 25000;
const RETRY_STEP_MS = 5000;
const MAX_RETRIES = 6;
const RESTART_DELAY_MS = 300;

let socket = null;
let retries = 0;

export function connect() {
  const myId = getMyId();
  if (socket || !myId || document.visibilityState === "hidden") return;
  try {
    socket = new WebSocket(getRealtimeUrl());
  } catch (error) {
    console.warn("Présence indisponible", error);
    return;
  }
  follow(socket, myId);
}

/** Coupe la liaison, sans la rétablir. */
export function disconnect() {
  const closing = socket;
  socket = null;
  closing?.close();
}

/** Repart de zéro, quand la personne change son choix de se montrer. */
export function reconnect() {
  disconnect();
  retries = 0;
  setTimeout(connect, RESTART_DELAY_MS);
}

function follow(opened, myId) {
  let lastRef = Number(JOIN_REF);
  let heartbeat;
  const send = (message) => opened.send(JSON.stringify(message));
  const nextRef = () => String((lastRef += 1));

  opened.addEventListener("open", () => {
    send(createJoinMessage(myId));
    heartbeat = setInterval(() => {
      send({ topic: "phoenix", event: "heartbeat", payload: {}, ref: nextRef() });
    }, HEARTBEAT_MS);
  });

  opened.addEventListener("message", ({ data }) => {
    const { event, ref, payload } = JSON.parse(data);
    if (event === "phx_reply" && ref === JOIN_REF && payload?.status === "ok") {
      retries = 0;
      if (isPresenceShared()) send(createTrackMessage(nextRef()));
    }
    if (event === "presence_state") replaceOnline(payload);
    if (event === "presence_diff") updateOnline(payload);
    if (event.startsWith("presence_")) showOnline();
  });

  opened.addEventListener("error", () => opened.close());
  opened.addEventListener("close", () => {
    clearInterval(heartbeat);
    if (socket !== opened) return;
    socket = null;
    if (document.visibilityState === "hidden" || retries >= MAX_RETRIES) return;
    retries += 1;
    setTimeout(connect, RETRY_STEP_MS * retries);
  });
}

/** Sans accord de la personne, elle regarde qui est là sans donner son identifiant. */
function createJoinMessage(myId) {
  const config = {
    broadcast: { self: false },
    presence: { key: isPresenceShared() ? myId : "" },
    private: false,
  };
  return {
    topic: TOPIC,
    event: "phx_join",
    payload: { config },
    ref: JOIN_REF,
    join_ref: JOIN_REF,
  };
}

function createTrackMessage(ref) {
  const payload = { type: "presence", event: "track", payload: { at: Date.now() } };
  return { topic: TOPIC, event: "presence", payload, ref, join_ref: JOIN_REF };
}
