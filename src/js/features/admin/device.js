/** Décrit l'appareil et le navigateur, pour comprendre un problème : « iPhone · Safari · … ». */
import { isInstalledApp } from "../../shared/legacy.js";

const DEVICES = ["iPad", "iPhone", "Android", "Mac", "Windows", "Linux"];
/** Dans cet ordre : Edge et Chrome se présentent aussi comme Safari. */
const BROWSERS = [
  { name: "Edge", pattern: /Edg/ },
  { name: "Chrome", pattern: /CriOS|Chrome/ },
  { name: "Firefox", pattern: /Firefox|FxiOS/ },
  { name: "Safari", pattern: /Safari/ },
];

export function describeDevice() {
  const { userAgent, maxTouchPoints } = navigator;
  return [
    getDevice(userAgent, maxTouchPoints),
    getBrowser(userAgent),
    isInstalledApp() ? "appli installée" : "navigateur",
    `${innerWidth}×${innerHeight}`,
  ].join(" · ");
}

/** Un iPad se présente comme un Mac, mais avec un écran tactile. */
export function getDevice(userAgent, maxTouchPoints) {
  if (/Macintosh/.test(userAgent) && maxTouchPoints > 1) return "iPad";
  return DEVICES.find((device) => userAgent.includes(device)) || "?";
}

export const getBrowser = (userAgent) =>
  BROWSERS.find(({ pattern }) => pattern.test(userAgent))?.name || "";
