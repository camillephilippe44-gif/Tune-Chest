/** Écriture de texte XML. */

const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
export const escapeXml = (text) => String(text).replace(/[&<>"]/g, (sign) => ENTITIES[sign]);

/**
 * Écrit une balise. `content` : d'autres balises déjà écrites, ou un nombre ; un texte libre
 * passe d'abord par `escapeXml`. Les contenus vides (`""`, `null`) sont ignorés.
 */
export function tag(name, attributes = {}, ...content) {
  const written = Object.entries(attributes)
    .map(([key, value]) => ` ${key}="${escapeXml(value)}"`)
    .join("");
  if (!content.length) return `<${name}${written}/>`;
  const inside = content.filter((part) => part !== null && part !== false).join("");
  return `<${name}${written}>${inside}</${name}>`;
}
