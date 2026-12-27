/** Enregistrements gardés sur cet appareil (IndexedDB). Le reste de l'appli passe par recordings.js. */
import { openStore } from "../../../services/open-store.js";
import { copyStoredSounds, markAsStored } from "./stored-sounds.js";

const run = openStore("tunechest-dic", "r");

export async function readAll() {
  const recordings = (await run("readonly", (store) => store.getAll())) || [];
  recordings.forEach(markAsStored);
  return recordings;
}

let lastChange = Promise.resolve();
/** Un changement à la fois : le suivant part ainsi des copies faites par le précédent. */
function changeInTurn(change) {
  const result = lastChange.then(change);
  lastChange = result.catch(() => {});
  return result;
}

/** Échoue sans rien changer dans la base si le son ne peut pas être relu. */
export const write = (recording) =>
  changeInTurn(async () => {
    const announceCopies = await copyStoredSounds(recording);
    await run("readwrite", (store) => store.put(recording));
    announceCopies();
  });

export const remove = (id) => changeInTurn(() => run("readwrite", (store) => store.delete(id)));
