/** Carte d'un sondage de dates : réponses de chacun, et la meilleure date marquée d'une étoile. */
import { setTextOrRemove } from "../../../shared/dom.js";
import { saveData, translate } from "../../../shared/legacy.js";
import { getMyPseudo } from "../../../shared/legacy-sharing.js";
import { listPseudos } from "../members.js";
import { render } from "../templates.js";
import { describePollDate } from "./poll-dates.js";
import { deletePoll, openPollMenu } from "./poll-menu.js";
import { countVotes, describePollType, vote } from "./polls.js";

export function createPollCard(band, poll, refresh) {
  return poll.done ? createFinishedPoll(band, poll, refresh) : createOpenPoll(band, poll, refresh);
}

function createFinishedPoll(band, poll, refresh) {
  const { content, refs } = render("finished-poll");
  refs.type.textContent = `📊 ${translate(describePollType(poll))}`;
  if (poll.ti) refs.title.textContent = ` · ${poll.ti}`;
  const chosen = poll.o.find(({ id }) => id === poll.done);
  refs.date.textContent = chosen ? describePollDate(chosen) : "";
  refs.remove.addEventListener("click", () => {
    deletePoll(band, poll);
    refresh();
  });
  return content;
}

function createOpenPoll(band, poll, refresh) {
  const { content, refs } = render("poll");
  const pseudo = getMyPseudo();
  const dates = poll.o || [];
  refs.title.textContent = ` · ${translate(describePollType(poll))}${poll.ti ? ` · ${poll.ti}` : ""}`;
  refs.menu.addEventListener("click", () => openPollMenu(band, poll, refresh));
  if (poll.by) refs.author.textContent = poll.by;
  else refs.proposedBy.remove();
  refs.help.textContent = pseudo ? "Réponds pour chaque date" : "Choisis ton pseudo pour répondre";

  const bestScore = Math.max(0, ...dates.map(({ id }) => countVotes(poll, id).score));
  refs.dates.append(...dates.map(createDate));
  const voters = Object.keys(poll.v || {});
  const waiting = listPseudos(band).filter((name) => !voters.includes(name));
  if (waiting.length) refs.waitingNames.textContent = waiting.join(", ");
  else refs.waiting.remove();
  return content;

  function createDate(date) {
    const { content: line, refs: parts } = render("poll-date");
    const { yes, maybe, no, score } = countVotes(poll, date.id);
    parts.date.textContent = (score && score === bestScore ? "⭐ " : "") + describePollDate(date);
    parts.counts.textContent = `✅ ${yes.length} · 🤔 ${maybe.length} · ❌ ${no.length}`;
    if (!pseudo) parts.answers.remove();
    for (const button of parts.answers.querySelectorAll("[data-answer]")) {
      const answer = Number(button.dataset.answer);
      const isChosen = poll.v?.[pseudo]?.[date.id] === answer;
      button.classList.toggle("sf", isChosen);
      button.setAttribute("aria-pressed", isChosen);
      button.addEventListener("click", () => {
        vote(poll, pseudo, date.id, answer);
        saveData();
        refresh();
      });
    }
    const voterGroups = [
      yes.length && `✅ ${yes.join(", ")}`,
      maybe.length && `🤔 ${maybe.join(", ")}`,
      no.length && `❌ ${no.join(", ")}`,
    ];
    setTextOrRemove(parts.voters, voterGroups.filter(Boolean).join(" · "));
    return line;
  }
}
