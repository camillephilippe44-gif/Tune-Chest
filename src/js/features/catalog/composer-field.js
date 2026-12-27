/** Champ « Compositeur », avec les compositeurs déjà connus en proposition. */
import { saveData, stopPlayback } from "../../bridges/common.js";
import { setComposer } from "../../shared/music/abc-fields.js";
import { redrawList } from "./redraw.js";
import { listComposers } from "./styles.js";
import { render } from "./templates.js";

export function createComposerField(tune) {
  const { content, refs } = render("composer");
  refs.composer.value = tune.comp || "";
  refs.composers.append(...listComposers().map((name) => new Option("", name)));
  refs.composer.addEventListener("change", () => {
    setComposer(tune, refs.composer.value.trim());
    saveData();
    stopPlayback();
    redrawList();
  });
  return content;
}
