/** Menu d'un sondage : retenir une date (elle entre dans l'agenda) ou supprimer le sondage. */
import {
  confirmAction,
  formatLongDay,
  saveData,
  toast,
  translate,
} from "../../../shared/legacy.js";
import { createId } from "../../../shared/legacy-sharing.js";
import { openActionSheet } from "../../../shared/legacy-songs.js";
import { DATE_CHOSEN, logActivity, POLL } from "../activity.js";
import { CONCERT, DEFAULT_HOURS, REHEARSAL } from "./events.js";
import { describePollDate } from "./poll-dates.js";
import { countVotes, RESIDENCY } from "./polls.js";

export function openPollMenu(band, poll, refresh) {
  const choices = (poll.o || []).map((date) => {
    const { yes, maybe, no } = countVotes(poll, date.id);
    return {
      label: `📅 ${translate("Retenir")} ${describePollDate(date)}`,
      detail: `✅ ${yes.length} · 🤔 ${maybe.length} · ❌ ${no.length}`,
      action: () => {
        chooseDate(band, poll, date);
        refresh();
        toast("📅 Date retenue", describePollDate(date));
      },
    };
  });
  const remove = {
    label: `🗑 ${translate("Supprimer le sondage")}`,
    isDanger: true,
    action: async () => {
      if (!(await confirmAction("Supprimer ce sondage ?"))) return;
      deletePoll(band, poll);
      refresh();
    },
  };
  openActionSheet(translate("Sondage"), [...choices, remove]);
}

export function deletePoll(band, poll) {
  band.polls = band.polls.filter((other) => other !== poll);
  saveData();
}

function chooseDate(band, poll, date) {
  const type = poll.ty === CONCERT ? CONCERT : REHEARSAL;
  const title = poll.ti || (poll.ty === RESIDENCY ? translate("Résidence") : "");
  band.ev.push({
    id: createId(),
    ty: type,
    d: date.d,
    h: date.h || DEFAULT_HOURS[type],
    ...(title && { ti: title }),
    ...(date.d2 && { info: `${translate("Jusqu’au")} ${formatLongDay(date.d2)}` }),
  });
  poll.done = date.id;
  logActivity(band, { action: DATE_CHOSEN, kind: POLL, name: describePollDate(date) });
  saveData();
}
