/** Les deux onglets de Céilí : Programmes et Répertoire. */
import { stopPlayback } from "../../bridges/common.js";
import { state } from "./state.js";
import { render } from "./templates.js";

export function createTabs(redraw) {
  const { content, refs } = render("tabs");
  for (const [button, showsRepertoire] of [
    [refs.programs, false],
    [refs.repertoire, true],
  ]) {
    button.classList.toggle("on", state.showsRepertoire === showsRepertoire);
    button.addEventListener("click", () => {
      stopPlayback();
      state.showsRepertoire = showsRepertoire;
      redraw();
    });
  }
  return content;
}
