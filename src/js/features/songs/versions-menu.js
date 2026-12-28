/** Choisir ses paroles, quand une chanson en a plusieurs, en ajouter et les renommer. */
import { askText, confirmAction, saveData, translate } from "../../bridges/common.js";
import { openActionSheet } from "../../bridges/songs.js";
import {
  addVersion,
  canRemoveVersion,
  chooseVersion,
  listVersions,
  removeVersion,
  renameVersion,
  setDefaultVersion,
} from "./lyrics-versions.js";

const getName = ({ name }) => name || translate("Paroles principales");
const findShown = (song) => listVersions(song).find(({ isShown }) => isShown);
export const getShownName = (song) => getName(findShown(song));

/** `onChange` : redessine ; `onWrite` : ouvre l'éditeur sur les paroles qu'on vient d'ajouter. */
export function openVersionsMenu(song, { onChange, onWrite }) {
  const versions = listVersions(song);
  const shown = findShown(song);
  const save = () => {
    saveData();
    onChange();
  };
  const choices = versions.map((version) => ({
    label: `${version.isShown ? "✓ " : ""}${getName(version)}`,
    detail: version.isDefault ? "Montrées à ceux qui n’ont pas choisi" : "",
    action() {
      chooseVersion(song, version.id);
      save();
    },
  }));
  const actions = [
    { label: "✏️ Renommer ces paroles", action: rename },
    ...(shown.isDefault ? [] : [{ label: "⭐ Montrer celles-ci par défaut", action: setDefault }]),
    ...(canRemoveVersion(shown.id)
      ? [{ label: "🗑 Supprimer ces paroles", isDanger: true, action: remove }]
      : []),
  ];
  const isAlone = versions.length < 2;
  openActionSheet("Quelles paroles afficher chez moi ?", [
    ...(isAlone ? [] : choices),
    {
      label: "＋ Copier celles-ci pour les raccourcir",
      detail: "Par exemple, pour ne garder que les chœurs",
      action: () => add({ isCopy: true }),
    },
    { label: "＋ Écrire d’autres paroles", action: () => add({ isCopy: false }) },
    ...(isAlone ? [] : actions),
  ]);

  async function add(options) {
    const name = await askName("");
    if (!name) return;
    addVersion(song, name, options);
    save();
    onWrite();
  }

  async function rename() {
    const name = await askName(getName(shown));
    if (!name) return;
    renameVersion(song, shown.id, name);
    save();
  }

  function setDefault() {
    setDefaultVersion(song, shown.id);
    save();
  }

  async function remove() {
    const question = "Supprimer ces paroles pour tout le groupe ? Les autres restent.";
    if (!(await confirmAction(question))) return;
    removeVersion(song, shown.id);
    save();
  }
}

const askName = async (name) =>
  ((await askText("Nom de ces paroles (ex. Chœurs, Texte complet) :", name)) || "").trim();
