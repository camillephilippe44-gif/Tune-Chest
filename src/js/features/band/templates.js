/** Gabarits de l'espace Groupe, et les petits morceaux communs à plusieurs écrans. */
import { loadTemplates } from "../../shared/dom.js";
import copyHome from "./copy-home/copy-home.html";
import expenseList from "./accounts/expense-list.html";
import expenses from "./accounts/expenses.html";
import sales from "./accounts/sales.html";
import split from "./accounts/split.html";
import treasury from "./accounts/treasury.html";
import agenda from "./agenda/agenda.html";
import agendaDialogs from "./agenda/dialogs.html";
import optionDialogs from "./agenda/option-dialogs.html";
import screens from "./band.html";
import checklists from "./checklists/checklists.html";
import contacts from "./contacts/contacts.html";
import firstSteps from "./first-steps/first-steps.html";
import repertoire from "./repertoire/repertoire.html";
import setPage from "./set-page/set-page.html";
import songPage from "./song-page/song-page.html";
import notepad from "./notepad/notepad.html";
import practice from "./practice/practice.html";
import proposals from "./setlists/proposals.html";
import setlists from "./setlists/setlists.html";
import settings from "./settings/settings.html";
import substitutes from "./substitutes/substitutes.html";

export const render = loadTemplates(
  [screens, agenda, agendaDialogs, repertoire, setPage, songPage, setlists, proposals]
    .concat(
      optionDialogs,
      expenses,
      expenseList,
      split,
      sales,
      treasury,
      contacts,
      checklists,
      notepad,
      practice,
      settings,
      substitutes,
      copyHome,
      firstSteps,
    )
    .join(""),
);

/** Message quand une liste est vide, ou pendant un chargement. */
export function createMessage(text) {
  const { content, refs } = render("message");
  refs.text.textContent = text;
  return content;
}
