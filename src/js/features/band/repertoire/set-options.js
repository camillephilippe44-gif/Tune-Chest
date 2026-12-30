/** Bouton « ⋯ » d'un set, sur sa carte et sur sa page : le dupliquer ou le supprimer. */
import { saveData } from "../../../bridges/common.js";
import { openActionSheet } from "../../../bridges/songs.js";
import { createRandomId } from "../../../shared/ids.js";
import { copyData } from "../../../shared/lists.js";
import { moveToBin, SET } from "../bin.js";
import { getSetName } from "./sets.js";

/** `onDuplicate` reçoit l'identifiant de la copie ; `onRemove` : le set est dans la corbeille. */
export function openSetOptions(band, set, { onDuplicate, onRemove }) {
  /** La synchro a pu remplacer le set depuis l'affichage. */
  const getSet = () => band.zs.find(({ id }) => id === set.id);
  openActionSheet(getSetName(band, set), [
    {
      label: "⧉ Dupliquer la suite",
      action: () => {
        const copy = { ...copyData(getSet() || set), id: createRandomId("gz") };
        copy.name = `${getSetName(band, copy)} (2)`;
        band.zs.push(copy);
        saveData();
        onDuplicate(copy.id);
      },
    },
    {
      label: "🗑 Supprimer la suite",
      detail: "Va dans la corbeille du groupe",
      isDanger: true,
      action: () => {
        const current = getSet();
        if (current) moveToBin(band, SET, current);
        onRemove();
      },
    },
  ]);
}
