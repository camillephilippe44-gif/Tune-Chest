/** Mes instruments dans un groupe, d'après ses réglages (⚙️ → Musiciens). */
import { usesCapo } from "../../shared/capo/capo-instruments.js";
import { getMyCapo } from "../../services/my-sets.js";
import { getMyId } from "../../bridges/common.js";
import { getMyPseudo } from "../../bridges/sharing.js";
import { findMusician } from "./accounts/expenses.js";
import { getMembers } from "./members.js";

/** Le pseudo gardé avec les membres sert hors ligne. */
function findMyName(band) {
  const me = getMyId();
  const member = me && getMembers(band).find(({ user_id: userId }) => userId === me);
  return member?.pseudo || getMyPseudo();
}

/** Faux si aucun de mes instruments ne se joue avec un capo : ses réglages sont alors cachés. */
export const canUseCapo = (band) => usesCapo(findMusician(band, findMyName(band))?.ins);

/** Un capo choisi avant de changer d'instrument est gardé, mais ne compte plus. */
export const getUsedCapo = (band, setId, itemId) =>
  canUseCapo(band) ? getMyCapo(setId, itemId) : 0;
