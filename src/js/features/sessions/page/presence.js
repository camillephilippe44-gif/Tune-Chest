/** « J'y serai » ou « Pas cette fois », à la prochaine date. */
import { describeError, getMyId, notify } from "../../../bridges/common.js";
import { hasPseudo, joinSession } from "../join.js";
import { formatDay, toDayCode } from "../schedule.js";
import { answerPresence } from "../store.js";
import { render } from "../templates.js";

export function createPresence({ session, answers, nextDate, language, refresh }) {
  const { card, ...refs } = render("session-presence").refs;
  refs.day.textContent = formatDay(nextDate, language);
  const mine = answers.find(({ user_id: userId }) => userId === getMyId());
  refs.yes.classList.toggle("p", mine?.going === true);
  refs.no.classList.toggle("p", mine?.going === false);
  const answer = async (isGoing) => {
    if (!(await hasPseudo())) return;
    try {
      await answerPresence(session.id, toDayCode(nextDate), isGoing);
    } catch (error) {
      notify(describeError(error));
      return;
    }
    if (isGoing && !session.isMember) await joinSession(session.id);
    refresh();
  };
  refs.yes.addEventListener("click", () => answer(true));
  refs.no.addEventListener("click", () => answer(false));
  fillPresent(
    refs,
    answers.filter(({ going }) => going),
  );
  return card;
}

function fillPresent(refs, present) {
  if (!present.length) {
    refs.names.remove();
    refs.count.textContent = "Personne n’a encore indiqué sa présence.";
    return;
  }
  refs.count.textContent = `✅ ${present.length} présent${present.length > 1 ? "s" : ""} :`;
  refs.names.textContent = ` ${present.map(({ pseudo }) => pseudo || "?").join(", ")}`;
}
