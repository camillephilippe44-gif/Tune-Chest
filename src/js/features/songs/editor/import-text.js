/** Paroles d'un fichier texte ou PDF. */
import { isPdfReaderMissing, readPdfText } from "./pdf-text.js";

const isPdf = ({ name, type }) => /\.pdf$/i.test(name) || type === "application/pdf";

/** Rend `{ text }`, ou `{ problem }` : ce qu'il faut dire à la personne. */
export async function readLyricsFile(file) {
  try {
    const text = await (isPdf(file) ? readPdfText(file) : file.text());
    return text?.trim() ? { text } : { problem: "Aucun texte trouvé (PDF scanné ?)." };
  } catch (error) {
    if (!isPdfReaderMissing(error)) return { problem: "Fichier illisible." };
    const problem = "Lecture du PDF impossible sans connexion. Copie le texte et colle-le.";
    return { problem };
  }
}
