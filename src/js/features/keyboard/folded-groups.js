/** Liste rangée par rythme, tout repliée : la première flèche déplie le premier groupe. */
export function openFirstGroup(event, listSelector) {
  if (event.key !== "ArrowDown") return;
  const header = document.querySelector(`${listSelector} .gh.t:not(.open)`);
  if (!header) return;
  event.preventDefault();
  header.click();
}
