/** Dans les réglages d'un élément : sa durée. */
import { createDurationField } from "../../../shared/duration/duration-field.js";
import { saveData } from "../../../bridges/common.js";
import { getItemSong, getUsualDuration } from "../../../bridges/setlists.js";
import { SONG } from "../items.js";

/** La durée d'une chanson est écrite sur la chanson : elle sert à toutes les setlists. */
export function createItemDuration(item, refresh) {
  const target = (item.k === SONG && getItemSong(item)) || item;
  const onInput = (seconds) => {
    if (target !== item) delete item.du;
    if (seconds) target.du = seconds;
    else delete target.du;
    saveData();
  };
  const usual = target === item ? getUsualDuration(item) : 0;
  return createDurationField(item.du || target.du, { onInput, onDone: refresh, usual });
}
