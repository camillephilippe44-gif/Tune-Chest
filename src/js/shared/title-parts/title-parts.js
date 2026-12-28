/** Morceaux d'un set côte à côte, chacun avec sa tonalité centrée en dessous. */

/** `parts` : `[{ title, key }]`. */
export function createTitleParts(parts) {
  const row = createSpan("title-parts");
  row.translate = false;
  parts.forEach(({ title, key }, index) => {
    const part = createSpan("title-part");
    // La barre suit le titre : elle ne commence jamais une ligne.
    part.append(index < parts.length - 1 ? `${title} /` : title);
    if (key) part.append(createSpan("title-part-key", key));
    row.append(...(index ? [" "] : []), part);
  });
  return row;
}

function createSpan(className, text = "") {
  const span = document.createElement("span");
  span.className = className;
  span.textContent = text;
  return span;
}
