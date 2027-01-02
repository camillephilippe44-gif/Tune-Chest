/** Où prendre des morceaux pour le répertoire d'un groupe : mes morceaux, les musiciens, les programmes. */
import { loadMemberCatalogs } from "../../bridges/band.js";
import { getMusicianFirstName, loadNamesOfPseudos } from "../../bridges/band-names.js";
import { getTunes } from "../../bridges/common.js";
import { getMyPseudo } from "../../bridges/sharing.js";
import { fetchFriendCatalogs } from "../../bridges/tune.js";
import { listCeilidhTunes } from "../../shared/ceilidh-tunes.js";
import { listProgramTunes } from "./model/group-repertoires.js";

/** `{ id, label, tunes, pseudo }` ; `pseudo` : le musicien qui les joue. */
export function listOwnSources(repertoire) {
  const own = new Set([...listCeilidhTunes(), ...getTunes().filter(({ draft }) => !draft)]);
  const sources = [{ id: "me", label: "Mes morceaux", tunes: [...own], pseudo: getMyPseudo() }];
  const played = listProgramTunes(repertoire);
  if (played.length) {
    sources.push({ id: "programs", label: "Programmes de ce groupe", tunes: played, isAll: true });
  }
  return sources;
}

/** Les membres du groupe, puis les autres musiciens qui montrent leurs morceaux. */
export async function loadMusicianSources({ holder }) {
  const members = holder?.sh ? await loadMemberCatalogs(holder).catch(() => []) : [];
  const others = await fetchFriendCatalogs().catch(() => []);
  await loadNamesOfPseudos(members.map(({ pseudo }) => pseudo));
  const isMember = ({ userId }) => members.some((member) => member.userId === userId);
  return [
    ...members.map(({ userId, pseudo, catalog }) => ({
      id: userId,
      label: getMusicianFirstName(pseudo),
      pseudo,
      tunes: catalog?.tunes || [],
      isHidden: !catalog,
    })),
    ...others
      .filter((other) => !isMember(other) && other.tunes.length)
      .map(({ userId, pseudo, name, tunes }) => ({ id: userId, label: name, pseudo, tunes }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  ];
}
