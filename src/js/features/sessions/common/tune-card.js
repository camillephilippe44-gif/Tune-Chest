/** Carte d'un morceau en commun : qui le joue, à quel niveau, et l'import. */
import { setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import {
  describeError,
  levelSymbol,
  normalizeTitle,
  notify,
  stopPlayback,
  toast,
} from "../../../shared/legacy.js";
import { copyTuneForSharing } from "../../../shared/legacy-sharing.js";
import { getRhythmColor } from "../../../shared/legacy-tune.js";
import { createOpenTune, createOwnedTag } from "../owned-tunes.js";
import { addTune } from "../repertoire/contents.js";
import { common } from "../state.js";
import { fetchRepertoire, saveRepertoire } from "../store.js";
import { render } from "../templates.js";

const PERFECT = 3;

export function createSharedTune(shared, context) {
  const { key, title, rhythm, tonality, versions, perfectCount } = shared;
  const { session, findOwnTune, drawList, redraw } = context;
  const { card, ...refs } = render("common-tune").refs;
  const ownTune = findOwnTune(title);
  setCssVariables(card, { "--rc": getRhythmColor(rhythm) });
  refs.title.textContent = title;
  refs.players.textContent = `👥 ${versions.length}/${session.memberCount}`;
  setTextOrRemove(refs.perfect, perfectCount && `${levelSymbol(PERFECT)}×${perfectCount}`);
  refs.tonality.textContent = tonality || "?";
  if (ownTune) refs.owned.replaceWith(createOwnedTag(ownTune));
  else refs.owned.remove();
  refs.names.textContent = versions.map(describePlayer).join(" · ");

  if (common.isComposing) {
    const isChosen = common.chosen.has(key);
    card.classList.toggle("is-chosen", isChosen);
    refs.check.textContent = isChosen ? "☑ " : "☐ ";
    refs.face.addEventListener("click", () => {
      if (!common.chosen.delete(key)) common.chosen.add(key);
      redraw();
    });
    return card;
  }
  refs.check.remove();
  refs.face.addEventListener("click", () => {
    stopPlayback();
    common.openKey = common.openKey === key ? null : key;
    drawList();
  });
  if (common.openKey === key) card.append(createOpenPart(shared, ownTune, session));
  return card;
}

/** « Bob ♪♪ » */
function describePlayer({ pseudo, tune }) {
  return `${pseudo || "?"}${tune.lvl > 0 ? ` ${levelSymbol(tune.lvl)}` : ""}`;
}

function createOpenPart({ best }, ownTune, session) {
  const { content, buttons } = createOpenTune(best.tune, {
    importLabel: ownTune ? `＋ Importer la version de ${best.pseudo || "?"}` : "＋ Importer",
    owner: best.pseudo || "",
  });
  if (session.isAdmin) {
    const { add } = render("add-to-official").refs;
    add.addEventListener("click", () => addToOfficial(session, best.tune));
    buttons.append(add);
  }
  return content;
}

/** Relit le répertoire juste avant : un autre administrateur a pu le changer. */
async function addToOfficial({ id: sessionId }, tune) {
  try {
    const repertoire = await fetchRepertoire(sessionId);
    const countBefore = repertoire.tunes.length;
    addTune(repertoire, copyTuneForSharing(tune), normalizeTitle);
    if (repertoire.tunes.length === countBefore) {
      notify("Déjà dans le répertoire de la session.");
      return;
    }
    await saveRepertoire(sessionId, repertoire);
    toast("⭐ Ajouté au répertoire de la session", tune.title);
  } catch (error) {
    notify(describeError(error));
  }
}
