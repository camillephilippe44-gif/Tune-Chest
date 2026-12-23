/**
 * Remplace partout les émojis qui servent d'icônes par les icônes dessinées de l'appli.
 *
 * À charger après la traduction (js/features/translation/), qui a besoin des émojis.
 */
import { drawIcons, drawIconsInText } from "./replace.js";

const SVG = "http://www.w3.org/2000/svg";

new MutationObserver((changes) => {
  for (const { type, target, addedNodes } of changes) {
    if (type === "characterData") drawIconsInText(target);
    else if (target.namespaceURI !== SVG) addedNodes.forEach(drawIcons);
  }
}).observe(document.body, { childList: true, subtree: true, characterData: true });
drawIcons(document.body);
