/** Champ « Ajouter un remplaçant » : un musicien qui a un compte ReelMate, ou juste un nom. */
import { findByFirstName, loadNamesOf } from "../first-names.js";
import { setTextOrRemove } from "../../../shared/dom.js";
import { isSignedIn, saveData, toastWarning } from "../../../bridges/common.js";
import { searchMusicians } from "../../../bridges/sharing.js";
import { findMusician } from "../accounts/expenses.js";
import { listPseudos } from "../members.js";
import { render } from "../templates.js";

const DELAY_MS = 350;
const MIN_LENGTH = 2;
const MAX_FOUND = 6;

/** `onAdded(musicien)` est appelée quand un remplaçant est ajouté. */
export function mountSubstituteSearch({ search, found }, band, onAdded) {
  let timer;
  let query = "";
  search.addEventListener("input", () => {
    clearTimeout(timer);
    query = search.value.trim();
    if (query.length < MIN_LENGTH) {
      found.replaceChildren();
      return;
    }
    drawFound([]);
    if (isSignedIn()) timer = setTimeout(() => lookFor(query), DELAY_MS);
  });

  async function lookFor(wanted) {
    try {
      const musicians = await searchMusicians(wanted);
      if (wanted === query) drawFound(musicians.slice(0, MAX_FOUND));
    } catch (error) {
      console.warn("Recherche impossible", error);
    }
  }

  function drawFound(musicians) {
    const withAccount = musicians.map(({ user_id: uid, pseudo, prenom, nom }) => {
      const fullName = [prenom, nom].filter(Boolean).join(" ");
      return createChoice(fullName || pseudo, fullName && pseudo, () => add(pseudo, uid));
    });
    const name = query;
    found.replaceChildren(
      ...withAccount,
      createChoice(name, "sans compte ReelMate", () => add(findByFirstName(name))),
    );
  }

  function add(name, uid) {
    if (listPseudos(band).includes(name)) {
      toastWarning("Ce musicien est déjà membre du groupe.");
      return;
    }
    if (!findMusician(band, name)) band.mus.push({ id: name });
    const musician = findMusician(band, name);
    delete musician.x;
    musician.sub = 1;
    if (uid) musician.uid = uid;
    saveData();
    if (uid) loadNamesOf([uid]).then((hasChanged) => hasChanged && onAdded(musician));
    search.value = "";
    query = "";
    found.replaceChildren();
    onAdded(musician);
  }
}

function createChoice(name, details, onChoose) {
  const { content, refs } = render("substitute-choice");
  refs.name.textContent = name;
  setTextOrRemove(refs.details, details);
  refs.add.addEventListener("click", onChoose);
  return content;
}
