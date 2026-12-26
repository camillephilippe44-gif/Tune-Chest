/** Morceaux reçus que je n'ai pas encore : lesquels mettre dans « À apprendre ». */

/**
 * `tunes` : `[{ index, title, learn }]`. Rend une fonction qui donne les choix :
 * `{ position du morceau reçu: à apprendre ou non }`.
 */
export function fillNewTunes({ newPart, newTunes, learnAll }, render, tunes) {
  if (!tunes.length) {
    newPart.remove();
    return () => ({});
  }
  const rows = tunes.map((tune) => createRow(render, tune));
  newTunes.append(...rows.map(({ row }) => row));
  if (rows.length === 1) learnAll.remove();
  learnAll.addEventListener("click", () => {
    const areAllChosen = rows.every(({ box }) => box.checked);
    for (const { box } of rows) box.checked = !areAllChosen;
  });
  return () => Object.fromEntries(rows.map(({ index, box }) => [index, box.checked]));
}

function createRow(render, { index, title, learn }) {
  const { row, box, ...refs } = render("new-tune").refs;
  refs.title.textContent = title;
  box.checked = learn;
  return { row, box, index };
}
