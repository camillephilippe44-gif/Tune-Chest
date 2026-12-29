/** Mes capos, à lire : ils se choisissent sur la page du set ou de la chanson. */
import { listCapos } from "./material.js";
import { render } from "./templates.js";

export const createCapos = (material) =>
  listCapos(material).map(({ title, key, capo }) => {
    const { row, name, playedKey, fret } = render("practice-capo").refs;
    name.textContent = title;
    playedKey.textContent = key;
    fret.textContent = capo ? `Capo ${capo}` : "Sans capo";
    fret.classList.toggle("is-none", !capo);
    return row;
  });
