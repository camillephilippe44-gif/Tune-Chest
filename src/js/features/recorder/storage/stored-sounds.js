/**
 * Sons relus de la base. Safari (constaté sur iOS 27) efface le fichier d'un son quand on réécrit sa
 * fiche telle quelle : le son est alors perdu. Avant de réécrire, on remplace donc chaque son relu
 * par une copie en mémoire, et on la donne aussi aux autres exemplaires de la fiche.
 */
const PART_BYTES = 8 * 1024 * 1024;

const storedSounds = new WeakSet();
/** Fiches données à l'appli, par `id` : le lecteur et la liste ont chacun la leur. */
const holders = new Map();
const listeners = new Set();

/** Appelle `listener({ id, blob })` quand un son relu de la base est remplacé par sa copie. */
export const onSoundCopied = (listener) => listeners.add(listener);

export function markAsStored(recording) {
  for (const { blob } of getSoundOwners(recording)) storedSounds.add(blob);
  const others = (holders.get(recording.id) || []).filter((reference) => reference.deref());
  holders.set(recording.id, [...others, new WeakRef(recording)]);
}

/** Rend la fonction à appeler une fois la fiche écrite, pour prévenir les autres exemplaires. */
export async function copyStoredSounds(recording) {
  const owners = getSoundOwners(recording).filter(({ blob }) => storedSounds.has(blob));
  const copies = await Promise.all(owners.map(({ blob }) => copySound(blob)));
  owners.forEach((owner, index) => (owner.blob = copies[index]));
  return () => copies.forEach((copy) => shareCopy(recording.id, copy));
}

/** La fiche, et sa sauvegarde d'avant la coupe. */
const getSoundOwners = (recording) =>
  [recording, recording.bak].filter((owner) => owner?.blob instanceof Blob);

export async function copySound(blob) {
  const parts = [];
  for (let start = 0; start < blob.size; start += PART_BYTES) {
    parts.push(await blob.slice(start, start + PART_BYTES).arrayBuffer());
  }
  return new Blob(parts, { type: blob.type });
}

function shareCopy(id, copy) {
  for (const reference of holders.get(id) || []) {
    const recording = reference.deref();
    if (!recording) continue;
    for (const owner of getSoundOwners(recording)) {
      if (storedSounds.has(owner.blob) && owner.blob.size === copy.size) owner.blob = copy;
    }
  }
  for (const listener of listeners) listener({ id, blob: copy });
}
