/**
 * Répertoires Céilí des groupes. Celui d'un groupe de ReelMate Band est dans le groupe (`krt`) : ses
 * membres l'ont sans autre invitation. Celui d'un groupe qui n'existe que dans Céilí est à part,
 * dans `kreps` : `{ id, name, rep: 1, sets: [], tunes }`, partagé comme un programme. `sets` reste
 * vide : une ancienne version de l'appli y voit un programme à remplir, sans se bloquer.
 */
import { getBands, getData } from "../bridges/common.js";

export const listSeparateRepertoires = () => getData().kreps || [];

/** `holder` : un groupe, ou un répertoire à part. */
export const getHolderTunes = (holder) => (holder?.rep ? holder.tunes : holder?.krt) || [];

/** Un morceau qui n'est peut-être que dans le répertoire d'un groupe. */
export function findGroupTune(id) {
  for (const holder of [...getBands(), ...listSeparateRepertoires()]) {
    const found = getHolderTunes(holder).find((tune) => String(tune.id) === String(id));
    if (found) return found;
  }
  return undefined;
}

/** Un répertoire reçu arrive parmi les programmes : il est rangé à sa place. */
export function sortRepertoires(programs) {
  for (const received of programs.filter(({ rep }) => rep)) {
    programs.splice(programs.indexOf(received), 1);
    getData().kreps = [...listSeparateRepertoires(), received];
  }
}
