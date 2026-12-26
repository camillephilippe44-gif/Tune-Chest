/**
 * Service worker : ouvre l'appli sans connexion, et affiche les notifications.
 *
 * Les deux versions de l'appli (public et test) partagent le même site : chacune a son cache, et ne
 * touche jamais à celui de l'autre. Le nom du cache suit la version : une nouvelle version repart
 * d'un cache neuf.
 */
import { VERSION_CODE } from "./js/version.js";

const IS_TEST_VERSION = /\/beta\/$/.test(new URL(self.registration.scope).pathname);
const TEST_CACHE_PREFIX = "b-";
const CACHE = (IS_TEST_VERSION ? TEST_CACHE_PREFIX : "") + VERSION_CODE;

/** Tout ce que la page charge au démarrage (vérifié par tools/check.py). */
const CORE = [
  "./",
  "index.html",
  "css/main.css",
  "js/features/fresh-page/index.js",
  "js/features/screen-edges/index.js",
  "js/main.js",
  "manifest.webmanifest",
  "icon-192-3.png",
  "icon-512-3.png",
  "apple-touch-icon-3.png",
  "qr.svg",
  "vendor/lame.min.js",
];
const TEST_ICONS = ["apple-touch-icon-b1.png", "icon-b1-192.png", "icon-b1-512.png"];

const SCORE_LIBRARY = "https://cdnjs.cloudflare.com/ajax/libs/abcjs/6.2.3/abcjs-basic-min.js";
/** Bibliothèques chargées seulement quand on s'en sert. */
const OTHER_LIBRARIES = /cdn\.jsdelivr\.net\/npm\/(jsqr|qrcode-generator)@/;
/** Adresses à usage unique, à ne pas garder : ?c=, ?r=, ?maj=. */
const SINGLE_USE_ADDRESS = /[?&](c|r|maj)=\d+/;

/** Nombre de messages non lus, lu aussi par l'appli (js/features/messages/inbox.js). */
const BADGE_CACHE = "tc-badge";
const BADGE_KEY = "/tc-badge";
const ICON = "icon-192-3.png";
const INBOX = "./#tab=inb";

// Installation et mise à jour
self.addEventListener("install", (event) => event.waitUntil(install()));
self.addEventListener("activate", (event) => event.waitUntil(activate()));

async function install() {
  const cache = await caches.open(CACHE);
  const files = IS_TEST_VERSION ? [...CORE, ...TEST_ICONS] : CORE;
  const requests = files.map(
    (file) => new Request(`${file}?v=${VERSION_CODE}`, { cache: "reload" }),
  );
  // Sans la bibliothèque des partitions, l'appli s'installe quand même.
  const addLibrary = cache.add(new Request(SCORE_LIBRARY, { mode: "cors" })).catch(() => {});
  await Promise.all([cache.addAll(requests), addLibrary]);
  await self.skipWaiting();
}

async function activate() {
  const names = await caches.keys();
  await Promise.all(names.filter(isOldCache).map((name) => caches.delete(name)));
  await self.clients.claim();
}

function isOldCache(name) {
  if (name === CACHE || name === BADGE_CACHE) return false;
  return name.startsWith(TEST_CACHE_PREFIX) === IS_TEST_VERSION;
}

// Fichiers de l'appli : le réseau d'abord, la copie gardée sans connexion ou s'il est trop lent
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  if (new URL(request.url).origin === location.origin) event.respondWith(readAppFile(request));
  else if (isLibrary(request.url)) event.respondWith(readLibrary(request));
});

/** Réseau trop lent (pub, sous-sol…) : on ouvre alors l'appli avec la copie gardée. */
const SLOW_AFTER_MS = 2000;
/** Ensuite, les autres fichiers de la même page viennent aussi de la copie, sans attendre. */
const TRUST_COPY_FOR_MS = 10000;
let trustCopyUntil = 0;

async function readAppFile(request) {
  const network = fetch(request.url, { cache: "no-cache" });
  // Recherche d'une mise à jour : la copie gardée répondrait toujours « rien de neuf ».
  const isSingleUse = SINGLE_USE_ADDRESS.test(new URL(request.url).search);
  const copy = isSingleUse ? null : await findCopyIfSlow(request, network);
  if (copy) return copy;
  try {
    const response = await network;
    if (response.ok && !isSingleUse) keepCopy(request, response.clone());
    return response;
  } catch {
    if (isSingleUse && request.mode !== "navigate") return Response.error();
    return (await findCopy(request)) || caches.match("index.html");
  }
}

const findCopy = (request) => caches.match(request, { ignoreSearch: true });

/** Rien si le réseau répond à temps, s'il échoue, ou si le fichier n'a pas de copie. */
async function findCopyIfSlow(request, network) {
  const delay = Date.now() < trustCopyUntil ? 0 : SLOW_AFTER_MS;
  const answered = network.then(
    () => true,
    () => true,
  );
  const tooSlow = new Promise((resolve) => setTimeout(() => resolve(false), delay));
  if (await Promise.race([answered, tooSlow])) return null;
  const copy = await findCopy(request);
  if (copy) trustCopyUntil = Date.now() + TRUST_COPY_FOR_MS;
  return copy;
}

const isLibrary = (address) => address === SCORE_LIBRARY || OTHER_LIBRARIES.test(address);

async function readLibrary(request) {
  const copy = await caches.match(request);
  if (copy) return copy;
  const response = await fetch(request);
  keepCopy(request, response.clone());
  return response;
}

async function keepCopy(request, response) {
  const cache = await caches.open(CACHE);
  await cache.put(request, response);
}

// Notifications
self.addEventListener("push", (event) => {
  event.waitUntil(Promise.all([increaseBadge(), showNotification(readPush(event.data))]));
});

function readPush(data) {
  if (!data) return {};
  try {
    return data.json();
  } catch {
    return { title: "ReelMate", body: data.text() };
  }
}

function showNotification({ title, body, tag, url }) {
  return self.registration.showNotification(title || "ReelMate", {
    body: body || "",
    tag: tag || "tc",
    icon: ICON,
    badge: ICON,
    data: { url: url || INBOX },
  });
}

/** Pastille sur l'icône de l'appli. Un échec n'empêche pas la notification. */
async function increaseBadge() {
  try {
    const cache = await caches.open(BADGE_CACHE);
    const stored = await cache.match(BADGE_KEY);
    const count = (stored ? parseInt(await stored.text(), 10) || 0 : 0) + 1;
    await cache.put(BADGE_KEY, new Response(String(count)));
    await self.navigator.setAppBadge?.(count);
  } catch (error) {
    console.warn("Pastille non mise à jour", error);
  }
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const address = event.notification.data?.url || "./";
  event.waitUntil(openApp(new URL(address, self.registration.scope).href));
});

/** Revient à l'appli si elle est ouverte ; sinon l'ouvre. */
async function openApp(address) {
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const openWindow = windows.find((client) => "focus" in client);
  if (!openWindow) return self.clients.openWindow(address);
  openWindow.postMessage({ tc: "open-inbox" });
  return openWindow.focus();
}
