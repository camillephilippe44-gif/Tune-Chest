/** Bloc « Coller un ABC ou importer un fichier » : ajoute un ou plusieurs morceaux d'un coup. */
import { createTuneId } from "../../core/tunes/tune-id.js";
import { addOptions } from "../../shared/dom.js";
import {
  displayTitle,
  getTunes,
  listRhythms,
  notify,
  refreshNavigation,
  saveData,
  toast,
  toastWarning,
} from "../../bridges/common.js";
import { parseAbc, refreshSearch } from "../../bridges/search.js";
import {
  addOrComplete,
  describeAddition,
  findByTitle,
  getSignature,
} from "../../shared/catalog-tunes.js";
import { mountLinkImport } from "./link-import.js";
import { readScoreFile } from "./score-files/read.js";

const EXAMPLE = `X:1
T:Exemple (jig inventée)
R:jig
M:6/8
L:1/8
K:Gmaj
|:GAB dBd|gfg dBG|GAB dBd|cBA AGE:|
|:DGG BGG|DGG B2d|efg fed|cBA AGE:|`;

/** `getTypedTitle` rend le titre tapé dans la recherche ; `onAdded` vide la recherche. */
export function mountPasteForm(refs, { getTypedTitle, onAdded }) {
  addOptions(
    refs.rhythm,
    listRhythms().map((rhythm) => ({ value: rhythm, label: rhythm })),
  );
  const submit = () => {
    const destination = { isToLearn: refs.isToLearn.checked, isDraft: refs.isDraft.checked };
    const text = refs.abc.value.trim();
    const isDone = text
      ? addPastedTunes(text, destination)
      : addTitleOnly(getTypedTitle(), refs.rhythm.value, destination);
    if (!isDone) return;
    refs.abc.value = "";
    onAdded();
    if (!text) refreshSearch();
  };
  refs.add.addEventListener("click", submit);
  refs.example.addEventListener("click", () => {
    refs.abc.value = EXAMPLE;
  });
  refs.files.addEventListener("change", async () => {
    const files = [...refs.files.files];
    const abc = await readFiles(files);
    refs.files.value = "";
    if (!abc) return;
    refs.abc.value = abc;
    submit();
  });
  mountLinkImport(refs);
}

/** Ajoute un morceau dont on n'a que le titre. Rend `true` s'il a été ajouté. */
function addTitleOnly(typedTitle, rhythm, destination) {
  const { isToLearn, isDraft } = destination;
  const title = displayTitle(typedTitle);
  if (!title) {
    notify("Tape un titre ou colle un ABC.");
    return false;
  }
  const known = findByTitle(title);
  if (known) {
    markAsKnown(known, isToLearn);
    return false;
  }
  const id = createTuneId();
  const tune = { id, title, rhythm, key: "?", abc: "", learn: isToLearn, stars: 0 };
  if (isDraft) tune.draft = 1;
  getTunes().push(tune);
  saveData();
  notify(`« ${title} » ajouté${describeDestination(destination)}.`);
  toast(describeAddition(destination), title);
  return true;
}

function markAsKnown(tune, isToLearn) {
  if (isToLearn) {
    Object.assign(tune, { learn: true, lvl: 0 });
    saveData();
    refreshNavigation();
  }
  notify("Déjà dans le catalogue.");
  toastWarning(isToLearn ? "Déjà là, marqué à apprendre" : "Déjà dans le catalogue", tune.title);
}

/** Ajoute les morceaux d'un texte ABC. Rend `false` si le texte n'en contient aucun. */
function addPastedTunes(text, destination) {
  const tunes = parseAbc(text);
  if (!tunes.length) {
    notify("Aucun morceau valide (il faut au moins X: et K:).");
    return false;
  }
  const signatures = new Set(getTunes().map(getSignature));
  const added = [];
  for (const tune of tunes) {
    const signature = getSignature(tune);
    if (signatures.has(signature)) continue;
    signatures.add(signature);
    added.push(addOrComplete(tune, destination));
  }
  saveData();
  reportPastedTunes(tunes, added, destination);
  return true;
}

function reportPastedTunes(tunes, added, destination) {
  const knownCount = tunes.length - added.length;
  const known = knownCount ? `, ${knownCount} déjà présent(s)` : "";
  notify(`${added.length} ajouté(s)${known}.`);
  if (!added.length) {
    toastWarning("Déjà dans le catalogue", tunes[0].title);
  } else if (added.length === 1) {
    toast(describeAddition(destination), describeTune(added[0]));
  } else {
    toast(`${added.length} morceaux ajoutés${describeDestination(destination)}`, "");
  }
}

function describeDestination({ isToLearn, isDraft }) {
  if (isDraft) return " en brouillon";
  return isToLearn ? " à apprendre" : "";
}

const describeTune = ({ title, rhythm, key }) =>
  [title, rhythm, key].filter((text) => text && text !== "?").join(" · ");

/** Texte ABC de tous les fichiers lisibles, numérotés à la suite. Signale les autres. */
async function readFiles(files) {
  const texts = [];
  const errors = [];
  for (const file of files) {
    try {
      texts.push(String(await readScoreFile(file)).trim());
    } catch ({ message }) {
      const isReadable = message?.length > 8;
      errors.push(isReadable ? message : `« ${file.name} » : lecture impossible.`);
    }
  }
  if (errors.length) notify(errors.join("\n"));
  return renumber(texts.join("\n\n"));
}

function renumber(abc) {
  let number = 0;
  return abc.replace(/^X:\s*\d*/gm, () => `X:${++number}`);
}
