/**
 * Liaison entre les appareils d'un même compte : de petits messages par le temps réel de Supabase,
 * sur un canal dont le nom vient d'un secret du compte. Rien n'y est gardé.
 *
 * Un message vaut `{ t: sujet, from, to, n: nom de l'appareil, … }`. Sujets : `hi` et `here` (je suis
 * là), `req`, `no`, `off` et `ans` (transfert, voir transfer.js).
 */
import { getRealtimeAccess, isSyncOn } from "../../../shared/legacy-account.js";
import { getData, saveData } from "../../../shared/legacy.js";
import { deviceId, getDeviceName } from "./identity.js";

const HEARTBEAT_MS = 25000;
const PRESENCE_MS = 45000;
const ONLINE_MS = 120000;
const RETRY_MS = 4000;
const MAX_RETRIES = 6;
const REOPEN_MS = 400;
const RETURN_MS = 800;
const START_MS = 3000;
const SECRET_BYTES = 16;
const NAME_BYTES = 12;
const JOIN_REF = "1";

/** États de la liaison, montrés au-dessus des enregistrements des autres appareils. */
export const CONNECTING = "connecting";
export const ACTIVE = "active";
export const REFUSED = "refused";
export const LOST = "lost";
export const IMPOSSIBLE = "impossible";

const channel = { socket: null, isJoined: false, name: "", topic: "", heartbeat: 0 };
let messageCount = 1;
let retries = 0;
let state = { status: "", detail: "" };
let peers = {};
const messageListeners = {};
let onChange = () => {};

export const getChannelState = () => state;
/** `listener()` à chaque changement d'état de la liaison ou d'un appareil. */
export function onChannelChange(listener) {
  onChange = listener;
}
/** Reçoit les messages d'un sujet. */
export function onMessage(subject, listener) {
  messageListeners[subject] = listener;
}

export function isDeviceOnline(id) {
  return Date.now() - (peers[id] || 0) < ONLINE_MS;
}

/** Rend `false` si la liaison n'est pas ouverte. */
export function sendMessage(message) {
  if (!channel.isJoined || channel.socket?.readyState !== WebSocket.OPEN) return false;
  const payload = { ...message, from: deviceId, n: getDeviceName() };
  send("broadcast", { type: "broadcast", event: "sig", payload });
  return true;
}

function send(event, payload, extra = {}) {
  const topic = event === "heartbeat" ? "phoenix" : channel.topic;
  const ref = String(++messageCount);
  channel.socket.send(JSON.stringify({ topic, event, payload, ref, ...extra }));
}

export function startChannel() {
  setTimeout(openChannel, START_MS);
  setInterval(checkChannel, PRESENCE_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") closeChannel();
    else setTimeout(openChannel, RETURN_MS);
  });
}

export async function openChannel() {
  if (channel.socket || !isSyncOn() || document.visibilityState === "hidden") return;
  const { url, token } = await getRealtimeAccess();
  const name = await getChannelName();
  if (channel.socket) return;
  setState(CONNECTING);
  try {
    channel.socket = new WebSocket(url);
  } catch {
    setState(IMPOSSIBLE);
    return;
  }
  Object.assign(channel, { name, topic: `realtime:tcd-${name}` });
  connectSocket(channel.socket, token);
}

function connectSocket(socket, token) {
  socket.addEventListener("open", () => {
    const config = {
      broadcast: { self: false, ack: false },
      presence: { key: "" },
      private: false,
    };
    const payload = { config, access_token: token || undefined };
    send("phx_join", payload, { ref: JOIN_REF, join_ref: JOIN_REF });
    channel.heartbeat = setInterval(() => send("heartbeat", {}), HEARTBEAT_MS);
  });
  socket.addEventListener("message", ({ data }) => {
    if (socket === channel.socket) receive(JSON.parse(data));
  });
  socket.addEventListener("error", () => socket.close());
  socket.addEventListener("close", ({ code }) => {
    if (socket === channel.socket) onSocketClosed(code);
  });
}

function receive({ event, ref, payload }) {
  if (event === "phx_reply" && ref === JOIN_REF) return onJoinReply(payload);
  if (event === "phx_error" || event === "phx_close") {
    return setState(REFUSED, state.detail || event);
  }
  if (event === "broadcast" && payload?.payload) receiveMessage(payload.payload);
}

function onJoinReply({ status, response } = {}) {
  if (status !== "ok") {
    setState(REFUSED, String(response?.reason || JSON.stringify(response) || "refus"));
    return;
  }
  channel.isJoined = true;
  retries = 0;
  setState(ACTIVE);
  sendMessage({ t: "hi" });
}

function onSocketClosed(code) {
  leaveSocket();
  if (state.status !== REFUSED) setState(LOST, code ? `code ${code}` : "");
  if (document.visibilityState === "hidden" || !isSyncOn() || retries >= MAX_RETRIES) return;
  retries++;
  setTimeout(openChannel, RETRY_MS * retries);
}

function leaveSocket() {
  clearInterval(channel.heartbeat);
  Object.assign(channel, { socket: null, isJoined: false });
}

export function closeChannel() {
  const { socket } = channel;
  leaveSocket();
  retries = 0;
  socket?.close();
}

/** Oublie les appareils vus, et se connecte à nouveau. */
export function reopenChannel() {
  peers = {};
  closeChannel();
  setTimeout(openChannel, REOPEN_MS);
  onChange();
}

/** Signale sa présence ; change de canal si le secret du compte a changé avec la synchro. */
async function checkChannel() {
  if (!channel.socket || !getData().dsk) return;
  if ((await getChannelName()) !== channel.name) reopenChannel();
  else sendMessage({ t: "hi" });
}

export function receiveMessage(message) {
  const { from, to, t: subject } = message;
  if (from === deviceId || (to && to !== deviceId)) return;
  const wasOnline = isDeviceOnline(from);
  peers[from] = Date.now();
  if (!wasOnline) onChange();
  if (subject === "hi") sendMessage({ t: "here", to: from });
  else messageListeners[subject]?.(message);
}

function setState(status, detail = "") {
  state = { status, detail };
  onChange();
}

async function getChannelName() {
  const data = getData();
  if (!data.dsk) {
    data.dsk = toHex(crypto.getRandomValues(new Uint8Array(SECRET_BYTES)));
    saveData();
  }
  const secret = new TextEncoder().encode(`reelmate-dev|${data.dsk}`);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", secret));
  return toHex(digest.slice(0, NAME_BYTES));
}

const toHex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
