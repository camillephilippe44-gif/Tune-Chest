/**
 * Notes personnelles du remplaçant, dans son propre catalogue : le groupe ne les voit pas.
 * `gnotes` = `[{ id: invitation, it: { titre: texte } }]` ; `GENERAL` : note de tout le concert.
 */
import { getCollection, saveData } from "../../bridges/common.js";

export const GENERAL = "*";

const findNotes = (concertId) => getCollection("gnotes").find(({ id }) => id === concertId);

export const getNote = (concertId, itemId) => findNotes(concertId)?.it?.[itemId] || "";

export function setNote(concertId, itemId, text) {
  let notes = findNotes(concertId);
  if (!notes) {
    notes = { id: concertId, it: {} };
    getCollection("gnotes").push(notes);
  }
  if (text) notes.it[itemId] = text;
  else delete notes.it[itemId];
  saveData();
}
