/** Cet appareil : un identifiant au hasard, et un nom que la personne peut changer. */
import { getDeviceKind } from "../../../bridges/account.js";
import { getCollection, saveData } from "../../../bridges/common.js";
import { BAND, readAppPath, TEACHING } from "../../../shared/apps.js";
import { isInstalledApp } from "../../../shared/device.js";
import { readSettingText, removeSetting, writeSettingText } from "../../../shared/storage.js";

const ID_KEY = "tc_devid";
const NAME_KEY = "tc_devname";
const ICON_KEY = "tc_devapp";
const ICON_NAMES = { [BAND]: "Band", [TEACHING]: "Teach" };

export const deviceId = readSettingText(ID_KEY) || createDeviceId();

function createDeviceId() {
  const random = Math.random().toString(36).slice(2, 10);
  const id = random + Date.now().toString(36).slice(-4);
  writeSettingText(ID_KEY, id);
  return id;
}

/**
 * Sur iPhone, chaque icône a sa propre mémoire : elle compte comme un appareil. Son appli est notée
 * une fois, car on peut ensuite passer à une autre appli dans la même icône.
 */
function getIconName() {
  if (!readSettingText(ICON_KEY) && isInstalledApp()) {
    const { app, isTest } = readAppPath(location.pathname);
    const words = [ICON_NAMES[app] || "ReelMate", isTest && "β"];
    writeSettingText(ICON_KEY, words.filter(Boolean).join(" "));
  }
  return readSettingText(ICON_KEY);
}

export const getDeviceName = () =>
  readSettingText(NAME_KEY) || [getDeviceKind(), getIconName()].filter(Boolean).join(" · ");

/** Un nom vide redonne le nom habituel : « iPhone », « Mac »… */
export function renameDevice(name) {
  if (name) writeSettingText(NAME_KEY, name);
  else removeSetting(NAME_KEY);
  if (registerDevice()) saveData();
}

/** Appareils du compte : `{ id, n: nom }`. */
const getDevices = () => getCollection("devs");

/** Inscrit cet appareil dans le compte, ou met son nom à jour. Rend `true` si la liste a changé. */
export function registerDevice() {
  const devices = getDevices();
  const name = getDeviceName();
  const known = devices.find((device) => device.id === deviceId);
  if (known?.n === name) return false;
  if (known) known.n = name;
  else devices.push({ id: deviceId, n: name });
  return true;
}

export const findDeviceName = (id) =>
  getDevices().find((device) => device.id === id)?.n || "autre appareil";
