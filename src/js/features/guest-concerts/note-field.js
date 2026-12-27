/** Champ d'une note personnelle, enregistrée quand on le quitte. */
import { getNote, setNote } from "./notes.js";

export function mountNote(field, concertId, itemId, onChange = () => {}) {
  field.value = getNote(concertId, itemId);
  field.addEventListener("change", () => {
    const text = field.value.trim();
    setNote(concertId, itemId, text);
    onChange(text);
  });
}
