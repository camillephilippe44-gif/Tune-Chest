/**
 * Groupe d'un programme : l'un de ceux de l'espace Groupe, ou un nom écrit seulement ici, pour jouer
 * avec quelqu'un sans lui ouvrir les arrangements d'un groupe. Un tel nom existe tant qu'un
 * programme ou un répertoire le porte. `gr` : nom du groupe ; `grs` : son partage, s'il en a un.
 */
import { getBands, normalizeTitle } from "../../../bridges/common.js";
import { listSeparateRepertoires } from "../../../shared/ceilidh-groups.js";
import { listPrograms } from "./programs.js";

const isSameName = (a, b) => normalizeTitle(a) === normalizeTitle(b);

/** Nom à jour : un groupe partagé peut avoir été renommé. Vide si rien n'est choisi. */
export function getGroup({ gr: name = "", grs: sharingId }) {
  const band = sharingId && getBands().find(({ sh: sharing }) => sharing?.id === sharingId);
  return band ? band.name : name;
}

export function setGroup(program, name) {
  delete program.gr;
  delete program.grs;
  if (!name) return;
  const band = getBands().find((other) => isSameName(other.name, name));
  program.gr = band ? band.name : name;
  if (band?.sh) program.grs = band.sh.id;
}

const getName = ({ name }) => name;
/** `[{ name, isBand }]` : les groupes de l'espace Groupe, puis ceux qui n'existent qu'ici. */
export function listGroups() {
  const groups = getBands().map(({ name }) => ({ name, isBand: true }));
  const names = [...listPrograms().map(getGroup), ...listSeparateRepertoires().map(getName)];
  for (const name of names) {
    if (!name || groups.some((group) => isSameName(group.name, name))) continue;
    groups.push({ name, isBand: false });
  }
  return groups;
}

export const isInGroup = (program, name) => !name || isSameName(getGroup(program), name);
