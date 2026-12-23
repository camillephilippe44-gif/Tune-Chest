/**
 * Transfert d'un enregistrement d'un appareil à l'autre, en direct (WebRTC) : le son ne passe par
 * aucun serveur. Celui qui a le fichier propose la connexion (`off`), l'autre répond (`ans`).
 */
import { findRecording, saveUnchanged } from "../storage/recordings.js";
import { isDeviceOnline, onMessage, openChannel, sendMessage } from "./channel.js";
import { CARD_FIELDS, listOtherHolders } from "./shared-cards.js";

const CONNECTION = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun.cloudflare.com:3478" }],
};
const PACKET_BYTES = 16384;
const READ_BYTES = PACKET_BYTES * 32;
const QUEUE_BYTES = 4 << 20;
const LOW_QUEUE_BYTES = 1 << 20;
const END = "EOF";
const RECEIVED = "OK";

const ROUTES_MS = 3000;
const ANSWER_MS = 12000;
const CONNECT_MS = 25000;
const OFFER_MS = 180000;
const TRANSFER_MS = 900000;
const GOODBYE_MS = 1000;

/** Échecs possibles de `fetchRecording`. */
export const FAILURES = {
  absent: "absent",
  noAnswer: "noAnswer",
  network: "network",
  cut: "cut",
  tooLong: "tooLong",
  incomplete: "incomplete",
  offline: "offline",
};

/** Connexions en cours, par numéro de demande. */
const offers = new Map();
const requests = new Map();

export function answerTransferRequests() {
  onMessage("req", (request) => offerRecording(request).catch(console.warn));
  onMessage("ans", ({ rid, sdp }) => {
    offers.get(rid)?.setRemoteDescription({ type: "answer", sdp }).catch(console.warn);
  });
  onMessage("off", (message) => requests.get(message.rid)?.onOffer(message));
  onMessage("no", ({ rid }) => requests.get(rid)?.fail(FAILURES.absent));
}

// Appareil qui a le son
async function offerRecording({ id, rid, from: to }) {
  const recording = await findRecording(id);
  if (!recording) {
    sendMessage({ t: "no", to, rid });
    return;
  }
  const connection = new RTCPeerConnection(CONNECTION);
  const data = connection.createDataChannel("f", { ordered: true });
  offers.set(rid, connection);
  const end = () => {
    connection.close();
    offers.delete(rid);
  };
  data.addEventListener("open", () => sendRecording(data, recording).catch(end));
  data.addEventListener("message", (event) => {
    if (event.data === RECEIVED) setTimeout(end, GOODBYE_MS);
  });
  await connection.setLocalDescription(await connection.createOffer());
  await waitForRoutes(connection);
  sendMessage({ t: "off", to, rid, sdp: connection.localDescription.sdp });
  setTimeout(() => {
    if (connection.connectionState !== "connected") end();
  }, OFFER_MS);
}

async function sendRecording(data, recording) {
  const { id, blob } = recording;
  const known = CARD_FIELDS.filter((name) => recording[name] != null);
  const meta = Object.fromEntries(known.map((name) => [name, recording[name]]));
  meta.u = recording.u || recording.t;
  data.send(JSON.stringify({ h: 1, id, size: blob.size, meta }));
  data.bufferedAmountLowThreshold = LOW_QUEUE_BYTES;
  for (let start = 0; start < blob.size; start += READ_BYTES) {
    if (data.readyState !== "open") return;
    if (data.bufferedAmount > QUEUE_BYTES) await waitForRoom(data);
    const bytes = await blob.slice(start, start + READ_BYTES).arrayBuffer();
    for (let offset = 0; offset < bytes.byteLength; offset += PACKET_BYTES) {
      data.send(bytes.slice(offset, offset + PACKET_BYTES));
    }
  }
  data.send(END);
}

const waitForRoom = (data) =>
  new Promise((resolve) => data.addEventListener("bufferedamountlow", resolve, { once: true }));

/** Chemins possibles entre les deux appareils : tous trouvés, ou assez attendu. */
function waitForRoutes(connection) {
  return new Promise((resolve) => {
    const check = () => connection.iceGatheringState === "complete" && resolve();
    setTimeout(resolve, ROUTES_MS);
    connection.addEventListener("icegatheringstatechange", check);
    check();
  });
}

// Appareil qui demande le son
/** Rend l'enregistrement reçu et gardé. Échoue avec un nom de `FAILURES`. */
export async function fetchRecording(card, onProgress) {
  await openChannel();
  const holders = listOtherHolders(card);
  const to = holders.find(isDeviceOnline) || holders[0];
  if (!to) throw new Error(FAILURES.absent);
  const rid = Math.random().toString(36).slice(2);
  try {
    return await requestRecording({ id: card.id, rid, to, onProgress });
  } finally {
    requests.delete(rid);
  }
}

function requestRecording({ id, rid, to, onProgress }) {
  return new Promise((resolve, reject) => {
    let connection = null;
    let timer = setTimeout(() => fail(FAILURES.noAnswer), ANSWER_MS);
    function end() {
      clearTimeout(timer);
      setTimeout(() => connection?.close(), GOODBYE_MS);
    }
    function fail(reason) {
      end();
      reject(new Error(reason));
    }
    function succeed(recording) {
      end();
      resolve(recording);
    }
    function onOffer({ sdp, from }) {
      if (connection) return;
      clearTimeout(timer);
      timer = setTimeout(() => fail(FAILURES.tooLong), TRANSFER_MS);
      connection = new RTCPeerConnection(CONNECTION);
      watchConnection(connection, fail);
      connection.addEventListener("datachannel", ({ channel: data }) => {
        const receiving = receiveRecording(data, onProgress);
        receiving.then(succeed).catch((error) => fail(error.message));
      });
      answerOffer(connection, sdp)
        .then((answer) => sendMessage({ t: "ans", to: from, rid, sdp: answer }))
        .catch(() => fail(FAILURES.network));
    }
    requests.set(rid, { onOffer, fail });
    if (!sendMessage({ t: "req", to, rid, id })) fail(FAILURES.offline);
  });
}

function watchConnection(connection, fail) {
  let wasConnected = false;
  connection.addEventListener("connectionstatechange", () => {
    if (connection.connectionState === "connected") wasConnected = true;
    if (connection.connectionState === "failed") {
      fail(wasConnected ? FAILURES.cut : FAILURES.network);
    }
  });
  setTimeout(() => {
    if (!wasConnected) fail(FAILURES.network);
  }, CONNECT_MS);
}

async function answerOffer(connection, sdp) {
  await connection.setRemoteDescription({ type: "offer", sdp });
  await connection.setLocalDescription(await connection.createAnswer());
  await waitForRoutes(connection);
  return connection.localDescription.sdp;
}

function receiveRecording(data, onProgress) {
  data.binaryType = "arraybuffer";
  const parts = [];
  let header = null;
  let received = 0;
  return new Promise((resolve, reject) => {
    const finish = async () => {
      const recording = await keepRecording(header, parts);
      data.send(RECEIVED);
      return recording;
    };
    data.addEventListener("message", ({ data: content }) => {
      if (content === END) {
        finish().then(resolve, reject);
      } else if (typeof content === "string") {
        header = JSON.parse(content);
      } else {
        parts.push(content);
        received += content.byteLength;
        onProgress(received / header.size);
      }
    });
  });
}

async function keepRecording({ id, size, meta }, parts) {
  const blob = new Blob(parts, { type: meta.mime || "audio/wav" });
  if (blob.size !== size) throw new Error(FAILURES.incomplete);
  const recording = { id, ...meta, blob };
  await saveUnchanged(recording);
  return recording;
}
