/** Setlist en plein écran, pour la lire de loin. */
import { openDialog } from "../../shared/dom.js";
import { canUseCapoInSetlist, loadMusicianFirstNames } from "../../bridges/setlists.js";
import { changeTextSize, createPage, mountShownChoice } from "./page.js";
import { EXPORT, openOutputDialog, PRINT } from "./print/output-dialog.js";
import { render } from "./templates.js";

export function openFullScreen(setlist) {
  const { refs } = render("full-screen");
  const close = openDialog(refs.screen);
  const draw = () => refs.page.replaceChildren(createPage(setlist));
  draw();
  mountShownChoice(refs.keys, "key", draw);
  if (canUseCapoInSetlist(setlist)) mountShownChoice(refs.capos, "capo", draw);
  else refs.capos.remove();
  loadMusicianFirstNames(setlist).then((hasChanged) => {
    if (hasChanged && refs.screen.isConnected) draw();
  });

  const resize = (steps) => {
    changeTextSize(steps);
    draw();
  };
  refs.smaller.addEventListener("click", () => resize(-1));
  refs.bigger.addEventListener("click", () => resize(1));
  refs.exportPdf.addEventListener("click", () => openOutputDialog(setlist, EXPORT));
  refs.print.addEventListener("click", () => openOutputDialog(setlist, PRINT));
  refs.close.addEventListener("click", close);
}
