/** « Avis des musiciens » : où en est chacun, les remplacements proposés, les morceaux pas connus. */
import { getMusicianFirstName } from "../../../bridges/band-names.js";
import { displayTitle, notify, saveData, stopPlayback } from "../../../bridges/common.js";
import { getMyPseudo } from "../../../bridges/sharing.js";
import { openDialog } from "../../../shared/dom.js";
import { replaceInFigure } from "../locate.js";
import { describeItem } from "../model/items.js";
import {
  acceptProposal,
  canDecide,
  countAnswers,
  listDoubts,
  listProposals,
  removeProposal,
} from "../model/review.js";
import { playScores } from "../play-scores.js";
import { render } from "../templates.js";
import { isWaitingInvitation, loadMusicians } from "./send.js";

export async function openReview(program, redraw) {
  const { refs } = render("review-dialog");
  const close = openDialog(refs.dialog, () => {
    stopPlayback();
    redraw();
  });
  refs.close.addEventListener("click", close);

  const draw = () => {
    const proposals = listProposals(program);
    const doubts = listDoubts(program);
    refs.proposals.replaceChildren(
      ...proposals.map((proposal) => createProposal(program, proposal, saveAndDraw)),
    );
    refs.doubts.replaceChildren(
      ...doubts.map((line) =>
        createDoubt(line, () => {
          close();
          replaceInFigure(line, redraw);
        }),
      ),
    );
    refs.proposalsTitle.hidden = !proposals.length;
    refs.doubtsTitle.hidden = !doubts.length;
    refs.nothing.hidden = proposals.length + doubts.length > 0;
  };
  function saveAndDraw() {
    stopPlayback();
    saveData();
    draw();
  }
  draw();
  const musicians = await loadMusicians(program).catch(() => []);
  refs.musicians.replaceChildren(...musicians.map((one) => createMusician(program, one)));
  // Les prénoms viennent d'arriver.
  draw();
}

function createMusician(program, musician) {
  const { content, refs } = render("review-musician");
  refs.name.textContent = musician.name;
  const { total, waiting } = countAnswers(program, musician.pseudo);
  refs.progress.textContent = isWaitingInvitation(musician)
    ? "invitation en attente"
    : `réponses : ${total - waiting}/${total}`;
  return content;
}

function createProposal(program, { id, by, item, place }, onChange) {
  const { content, refs } = render("review-proposal");
  const isMine = by === getMyPseudo();
  const proposed = describeItem(item);
  const former = place && describeItem(place.replaced);
  refs.by.textContent = getMusicianFirstName(by);
  refs.place.textContent = place ? `${place.set.name}, fig. ${place.number}` : "";
  fillTune(refs.playFormer, refs.former, former);
  fillTune(refs.playProposed, refs.proposed, proposed);
  refs.formerRow.hidden = !former;
  refs.gone.hidden = Boolean(place);
  refs.accept.hidden = !canDecide(program) || !place;
  refs.refuse.hidden = !canDecide(program) && !isMine;
  refs.refuse.textContent = canDecide(program) ? "✕ Refuser" : "✕ Retirer";
  refs.accept.addEventListener("click", () => {
    if (!acceptProposal(program, id))
      notify("Ce morceau vient d’être changé par quelqu’un d’autre.");
    onChange();
  });
  refs.refuse.addEventListener("click", () => {
    removeProposal(program, id);
    onChange();
  });
  return content;
}

function fillTune(play, title, tune) {
  title.textContent = [displayTitle(tune?.title || "?"), tune?.key].filter(Boolean).join(" · ");
  play.disabled = !tune?.abc;
  play.addEventListener("click", () => playScores(play, [tune.abc]));
}

function createDoubt({ tune, set, number, names }, onReplace) {
  const { content, refs } = render("review-doubt");
  refs.title.textContent = displayTitle(tune.title);
  refs.details.textContent = `${set.name}, fig. ${number} · ✕ ${names.map(getMusicianFirstName).join(", ")}`;
  refs.replace.addEventListener("click", onReplace);
  return content;
}
