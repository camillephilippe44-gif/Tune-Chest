/** Dans les réglages d'un élément : sa durée, et celle de sa présentation. */
import { createDurationField } from "../../../shared/duration/duration-field.js";
import { saveData } from "../../../bridges/common.js";
import { getItemSong, getUsualDuration } from "../../../bridges/setlists.js";
import { NOTE, SONG } from "../items.js";
import { render } from "../templates.js";
import { writeSeconds } from "./summary.js";
import { getPresentation } from "./total.js";

/** La durée d'une chanson est écrite sur la chanson : elle sert à toutes les setlists. */
export function createItemTimes(item, setlist, refresh) {
  const { content, refs } = render("setlist-times");
  const target = (item.k === SONG && getItemSong(item)) || item;
  const onInput = (seconds) => {
    if (target !== item) delete item.du;
    if (seconds) target.du = seconds;
    else delete target.du;
    saveData();
  };
  const usual = target === item ? getUsualDuration(item) : 0;
  refs.duration.replaceWith(
    createDurationField(item.du || target.du, { onInput, onDone: refresh, usual }),
  );
  if (item.k === NOTE || item.en) refs.speech.remove();
  refs.presentation.placeholder = getPresentation(setlist);
  refs.presentation.value = item.tr ?? "";
  refs.presentation.addEventListener("input", () => {
    writeSeconds(item, "tr", refs.presentation.value);
    saveData();
  });
  refs.presentation.addEventListener("change", refresh);
  return content;
}
