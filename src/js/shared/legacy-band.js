/** Pont vers l'ancien code : ce dont l'espace Groupe a besoin. */
/* global cropPhoto, avShrink, sgInfo, zGrid, zSheet, attHtml, openGrid, openGridView, musImport,
   tKey */
import { toElement } from "./legacy.js";

// Photo du groupe
/** Recadrage au doigt. Rend l'image (texte data:), ou rien si la personne annule. */
export const cropImage = (file) => cropPhoto(file);
/** Réduit une image, pour qu'elle voyage avec le groupe. */
export const shrinkImage = (image) => avShrink(image);

export const editNewSong = (song) => sgInfo(song, { isNew: true });

// Grille libre d'un set (js/features/band/free-grid.js)
export const openFreeSheet = (setId, isEditing) => zGrid(setId, isEditing);
export const createSheetPreview = (sheet) => toElement(zSheet(sheet));
export const createSetAttachments = (set) => toElement(attHtml(`z:${set.id}`));

// Morceaux du groupe
export const viewTuneGrid = (id) => openGridView(id);
export const editTuneGrid = (id) => openGrid(id);
/** Copie un morceau du groupe dans Mes morceaux. */
export function copyToOwnTunes(tune, bandName) {
  const { by, ...copy } = JSON.parse(JSON.stringify(tune));
  musImport([{ ...copy, id: String(Date.now()) }], [], bandName);
}
/** Clé d'un morceau : la même pour toutes les versions d'un même titre. */
export const getTuneKey = (tune) => tKey(tune);
