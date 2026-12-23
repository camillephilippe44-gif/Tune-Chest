/** Traduit la page au fur et à mesure qu'elle change. */

/** Textes de la personne, partitions et noms propres : jamais traduits. */
const KEPT = [
  "textarea, script, style, svg",
  "[translate=no], [contenteditable=true]",
  ".abctv, .notr",
].join(", ");
const ATTRIBUTES = ["placeholder", "title", "aria-label", "label"];

/** `translate(texte)` rend le texte traduit. */
export function watchPage(translate) {
  const observer = new MutationObserver((changes) => {
    for (const { type, target, addedNodes } of changes) {
      if (type === "characterData") translateNode(target, translate);
      else if (type === "attributes") translateAttributes(target, translate);
      else addedNodes.forEach((node) => translateNode(node, translate));
    }
    // Les textes qu'on vient d'écrire ne sont pas à traduire une deuxième fois.
    observer.takeRecords();
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ATTRIBUTES,
  });
  setTimeout(() => translateNode(document.body, translate), 0);
}

function translateNode(node, translate) {
  if (node.nodeType === Node.TEXT_NODE) {
    if (node.parentElement && !node.parentElement.closest(KEPT)) translateText(node, translate);
  } else if (node.nodeType === Node.ELEMENT_NODE) {
    translateElement(node, translate);
  }
}

function translateElement(element, translate) {
  // Champs de texte : on traduit l'exemple et l'infobulle, jamais le contenu.
  if (element.matches("textarea")) translateAttributes(element, translate);
  for (const field of element.querySelectorAll("textarea")) translateAttributes(field, translate);
  if (element.closest(KEPT)) return;

  translateAttributes(element, translate);
  const isKept = (node) => node.nodeType === Node.ELEMENT_NODE && node.matches(KEPT);
  const walker = document.createTreeWalker(
    element,
    NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
    (node) => (isKept(node) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  );
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.nodeType === Node.ELEMENT_NODE) translateAttributes(node, translate);
    else translateText(node, translate);
  }
}

function translateText(node, translate) {
  const translated = translate(node.nodeValue);
  if (translated !== node.nodeValue) node.nodeValue = translated;
}

function translateAttributes(element, translate) {
  for (const name of ATTRIBUTES) {
    const text = element.getAttribute(name);
    if (!text) continue;
    const translated = translate(text);
    if (translated !== text) element.setAttribute(name, translated);
  }
}
