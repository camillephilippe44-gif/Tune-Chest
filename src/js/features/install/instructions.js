/** Comment installer l'appli, selon l'appareil. */
import { loadTemplates } from "../../shared/dom.js";
import html from "./install.html";

export const render = loadTemplates(html);

/** Un iPad récent se présente comme un Mac, mais avec un écran tactile. */
const isApplePhoneOrTablet = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isAndroid = () => /android/i.test(navigator.userAgent);

export const isPhoneOrTablet = () => isApplePhoneOrTablet() || isAndroid();

export function createInstructions() {
  if (isApplePhoneOrTablet()) return render("how-ios").content;
  return render(isAndroid() ? "how-android" : "how-computer").content;
}
