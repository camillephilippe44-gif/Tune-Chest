/** Titres gardés sur une seule ligne : la fin qui dépasse est remplacée par « … ». */

/** Les `count` premières lettres de textes qui se suivent, puis « … ». Calcul pur, testé. */
export function cutTexts(texts, count) {
  const kept = [];
  let left = count;
  for (const text of texts) {
    if (left <= 0) break;
    kept.push(text.slice(0, left));
    left -= text.length;
  }
  if (count >= texts.join("").length) return kept;
  const end = (kept.pop() || "").replace(/[\s/]+$/, "");
  return [...kept, `${end}…`];
}

/** À appeler une fois la page à l'écran, à sa largeur. */
export function cutTitles(page) {
  for (const title of page.querySelectorAll(".setlists-page-names")) cutTitle(title);
}

function cutTitle(title) {
  const isTooLong = () => title.scrollWidth > title.clientWidth + 1;
  if (!isTooLong()) return;
  const row = title.querySelector(".title-parts");
  const parts = row ? [...row.querySelectorAll(".title-part")] : [title];
  const texts = parts.map((part) => part.firstChild.data);
  const write = (count) => {
    const kept = cutTexts(texts, count);
    kept.forEach((text, index) => (parts[index].firstChild.data = text));
    row?.replaceChildren(...parts.slice(0, kept.length));
  };
  let fitting = 0;
  let tooLong = texts.join("").length;
  while (tooLong - fitting > 1) {
    const middle = Math.floor((fitting + tooLong) / 2);
    write(middle);
    if (isTooLong()) tooLong = middle;
    else fitting = middle;
  }
  write(fitting);
}
