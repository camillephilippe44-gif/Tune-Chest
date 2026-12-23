/** Remplacement des émojis dans la page, sans toucher aux textes écrits par les musiciens. */
import { createIcon } from "../../shared/icons/icons.js";
import { translate } from "../../bridges/common.js";
import { EMOJIS, ICONS } from "./emojis.js";

/** Dessins, champs, partitions, paroles et messages gardent leurs émojis. */
const KEPT = [
  "svg, option, select, textarea, input, script, style",
  ".score, .abctv, .sgtx, .sgn, .notr",
  "[contenteditable=true], [style*='pre-wrap']",
].join(", ");

/** `node` : texte ou élément qui vient d'apparaître. */
export function drawIcons(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    drawIconsInText(node);
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE || node.closest(KEPT)) return;
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) {
    if (hasEmoji(walker.currentNode.nodeValue)) texts.push(walker.currentNode);
  }
  texts.forEach(drawIconsInText);
}

export function drawIconsInText(textNode) {
  if (!hasEmoji(textNode.nodeValue)) return;
  if (!textNode.parentElement || textNode.parentElement.closest(KEPT)) return;
  // Traduit d'abord : les traductions sont rangées avec leur émoji.
  const pieces = translate(textNode.nodeValue).split(EMOJIS).filter(Boolean);
  textNode.replaceWith(
    ...pieces.map((piece) => (ICONS.has(piece) ? createIcon(ICONS.get(piece)) : piece)),
  );
}

const hasEmoji = (text) => Boolean(text) && text.search(EMOJIS) >= 0;
