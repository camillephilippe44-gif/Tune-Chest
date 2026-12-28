/** Setlist en plein écran, pour la lire de loin. */
import { openDialog } from "../../shared/dom.js";
import { loadMusicianFirstNames } from "../../bridges/setlists.js";
import { mountDisplay } from "./display.js";
import { changeTextSize, createPage, fitPage } from "./page.js";
import { EXPORT, openOutputDialog, PRINT } from "./print/output-dialog.js";
import { render } from "./templates.js";

export function openFullScreen(setlist) {
  const { refs } = render("full-screen");
  const draw = () => {
    const page = createPage(setlist);
    refs.page.replaceChildren(page);
    fitPage(page);
  };
  const close = openDialog(refs.screen, () => window.removeEventListener("resize", draw));
  window.addEventListener("resize", draw);
  const showDisplay = mountDisplay(refs, setlist, draw);
  draw();
  loadMusicianFirstNames(setlist).then((hasChanged) => {
    if (hasChanged && refs.screen.isConnected) draw();
  });

  const resize = (steps) => {
    changeTextSize(steps);
    draw();
  };
  refs.smaller.addEventListener("click", () => resize(-1));
  refs.bigger.addEventListener("click", () => resize(1));
  /** L'affichage peut avoir changé dans la fenêtre d'export. */
  const output = (action) =>
    openOutputDialog(setlist, action, () => {
      showDisplay();
      draw();
    });
  refs.exportPdf.addEventListener("click", () => output(EXPORT));
  refs.print.addEventListener("click", () => output(PRINT));
  refs.close.addEventListener("click", close);
}
