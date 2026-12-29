/** Qui joue quel instrument, morceau par morceau ; les pastilles du set s'en déduisent. */
import { getFirstName } from "../first-names.js";
import { addOptions } from "../../../shared/dom.js";
import {
  findInstrumentCodes,
  listInstruments,
  readInstruments,
} from "../../../shared/instruments/instruments.js";
import { translate } from "../../../bridges/common.js";
import { findMusician, listMusicians } from "../accounts/expenses.js";
import { listPseudos } from "../members.js";
import {
  chooseInstrument,
  chooseSongInstrument,
  countPlayers,
  countWrittenPlayers,
  getPlayerName,
  namePlayer,
  readSongInstruments,
  readTuneInstruments,
  removeLastPlayer,
} from "../repertoire/tune-instruments.js";
import { render } from "../templates.js";

const REMOVED = "-";

/** Instruments écrits en toutes lettres : ils restent un texte libre. */
export const hasFreeText = ({ ins: text }) => Boolean(text) && !readInstruments(text);

const listPositions = (band) => Array.from({ length: countPlayers(band) }, (_, index) => index);

/** Une pastille par musicien, à toucher pour changer d'instrument. */
export function createTunePlayers(page, index) {
  if (hasFreeText(page.set)) return [];
  const table = readTuneInstruments(page.set);
  return listPositions(page.band).map((position) => {
    const code = table[index][position] || "";
    const before = index ? table[index - 1][position] : code;
    return createPlayerBadge(page.band, position, {
      code,
      isChange: Boolean(before && code && before !== code),
      onChoose(chosen) {
        chooseInstrument(page.getSet(), { tune: index, position }, chosen);
        page.redraw();
      },
    });
  });
}

/** Une pastille par musicien, pour toute la chanson. */
export function createSongPlayers({ band, song, getSong, redraw }) {
  const codes = readSongInstruments(song);
  return listPositions(band).map((position) =>
    createPlayerBadge(band, position, {
      code: codes[position] || "",
      onChoose(chosen) {
        chooseSongInstrument(getSong(), position, chosen);
        redraw();
      },
    }),
  );
}

/** Instruments notés pour ce musicien dans ⚙️ → Musiciens. */
const listPlayedCodes = (band, position) =>
  findInstrumentCodes(findMusician(band, getPlayerName(band, position))?.ins);

function createPlayerBadge(band, position, { code, isChange = false, onChoose }) {
  const { content, refs } = render("tune-player");
  refs.name.textContent = getFirstName(getPlayerName(band, position)) || position + 1;
  refs.code.textContent = code.replace("-", "→") || "?";
  refs.code.classList.toggle("is-change", isChange);
  refs.code.classList.toggle("is-unknown", !code);
  addOptions(refs.choice, listInstruments(code, listPlayedCodes(band, position)));
  refs.choice.value = code;
  refs.choice.addEventListener("change", () => onChoose(refs.choice.value));
  return content;
}

/** Prénom de chaque musicien, dans l'ordre des pastilles : le même pour tous les sets. */
export function mountPlayers({ players, addPlayer }, { band, redraw }) {
  const positions = listPositions(band);
  const names = listMusicians(band, listPseudos(band));
  players.append(...positions.map(createPlayer));
  addPlayer.addEventListener("click", () => {
    const used = positions.map((position) => getPlayerName(band, position));
    namePlayer(band, positions.length, names.find((name) => !used.includes(name)) || "");
    redraw();
  });

  function createPlayer(position) {
    const { content, refs } = render("set-player");
    const name = getPlayerName(band, position);
    const isLast = position === positions.length - 1;
    const isRemovable = isLast && position > 0 && position >= countWrittenPlayers(band);
    refs.unnamed.textContent = `${translate("Musicien")} ${position + 1}`;
    addOptions(
      refs.name,
      [...new Set([...names, name])].filter(Boolean).map((value) => ({
        value,
        label: getFirstName(value),
      })),
    );
    if (isRemovable) addOptions(refs.name, [{ value: REMOVED, label: translate("✕ Retirer") }]);
    refs.name.value = name;
    refs.name.addEventListener("change", () => {
      if (refs.name.value === REMOVED) removeLastPlayer(band);
      else namePlayer(band, position, refs.name.value);
      redraw();
    });
    return content;
  }
}
