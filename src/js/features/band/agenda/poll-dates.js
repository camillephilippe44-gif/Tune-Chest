/** Date d'un sondage, écrite pour être lue. */
import { formatShortDay } from "../../../bridges/common.js";

export function describePollDate({ d: day, h: hour, d2: lastDay }) {
  const end = lastDay && lastDay !== day ? ` → ${formatShortDay(lastDay)}` : "";
  return formatShortDay(day) + end + (hour ? ` · ${hour}` : "");
}
