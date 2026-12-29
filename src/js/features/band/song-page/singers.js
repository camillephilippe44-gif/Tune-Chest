/** Chant principal et chœurs d'une chanson : un ou plusieurs prénoms, à toucher. */
import { getFirstName, readFirstNames } from "../first-names.js";
import { askText } from "../../../bridges/common.js";
import { BACKING, LEAD, listSingers, readSingers, toggleSinger } from "../../../shared/singers.js";
import { listMusicians } from "../accounts/expenses.js";
import { listPseudos } from "../members.js";
import { render } from "../templates.js";

/** `page` : voir song-page.js. */
export function mountSingers(refs, page) {
  const names = listSingers(listMusicians(page.band, listPseudos(page.band)), page.band.songs);
  refs.lead.append(...createSingers(LEAD));
  refs.backing.append(...createSingers(BACKING));

  function createSingers(field) {
    const singing = readSingers(page.song[field]);
    const toggle = (name) => {
      page.change(field, toggleSinger(page.getSong()[field], name));
      page.redraw();
    };
    const { add } = render("new-singer").refs;
    add.addEventListener("click", async () => {
      const [name] = readSingers(readFirstNames(await askText("Prénom :", "")));
      if (name && !readSingers(page.getSong()[field]).includes(name)) toggle(name);
    });
    return [...names.map((name) => createSinger(name, singing.includes(name), toggle)), add];
  }
}

function createSinger(name, isSinging, toggle) {
  const { singer } = render("singer").refs;
  singer.textContent = getFirstName(name);
  singer.classList.toggle("on", isSinging);
  singer.ariaPressed = String(isSinging);
  singer.addEventListener("click", () => toggle(name));
  return singer;
}
