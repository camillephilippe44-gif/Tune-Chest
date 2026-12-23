/** Écran « Séance du jour ». */
import { openTuneCard } from "../../shared/legacy-catalog.js";
import {
  displayTitle,
  levelSymbol,
  playShownVersion,
  showScreen,
  stopPlayback,
  toast,
} from "../../shared/legacy.js";
import { DAY_MS, explainReview } from "./schedule.js";
import {
  getDoneIds,
  getDueDate,
  getSettings,
  getStatistics,
  getTodaySession,
  recordAnswer,
  saveSettings,
  startAnotherSession,
} from "./session.js";
import { render } from "./templates.js";

export function showReviewScreen() {
  const { content, refs } = render("screen");
  const tunes = getTodaySession();
  const doneIds = getDoneIds();
  const statistics = getStatistics();

  refs.playedToday.textContent = statistics.playedToday;
  refs.streak.textContent = statistics.streak;
  refs.streakUnit.textContent = `jour${statistics.streak > 1 ? "s" : ""} de suite`;
  refs.trackedCount.textContent = statistics.trackedCount;

  refs.tunes.replaceWith(...tunes.map((tune) => createCard(tune, doneIds.has(String(tune.id)))));
  if (tunes.length) refs.nothing.remove();
  else if (statistics.trackedCount) refs.advice.remove();

  mountSettings(refs);
  showScreen(content);
}

function mountSettings({ another, tuneCount, age }) {
  const settings = getSettings();
  tuneCount.value = settings.n;
  age.value = settings.age;
  const save = () => saveSettings({ tuneCount: Number(tuneCount.value), age: Number(age.value) });
  const restart = () => {
    startAnotherSession();
    showReviewScreen();
  };
  another.addEventListener("click", restart);
  age.addEventListener("change", save);
  tuneCount.addEventListener("change", () => {
    save();
    restart();
  });
}

function createCard(tune, isDone) {
  const { content, refs } = render("tune");
  refs.card.dataset.tune = tune.id;
  refs.title.textContent = displayTitle(tune.title);
  refs.detail.textContent = describeTune(tune);
  refs.reason.textContent = explainReview(tune, Date.now());
  refs.title.addEventListener("click", () => {
    stopPlayback();
    openTuneCard(tune);
  });
  if (isDone) {
    refs.card.classList.add("review-done");
    refs.buttons.replaceChildren(render("done").content);
    return content;
  }
  refs.play.addEventListener("click", () => {
    if (tune.abc) playShownVersion(tune);
  });
  refs.failed.addEventListener("click", () => answer(tune, false));
  refs.played.addEventListener("click", () => answer(tune, true));
  return content;
}

function describeTune(tune) {
  const details = [tune.rhythm || "", tune.key || ""];
  if (tune.lvl > 0) details.push(levelSymbol(tune.lvl));
  return details.join(" · ");
}

function answer(tune, isSuccess) {
  recordAnswer(tune, isSuccess);
  if (isSuccess) {
    const days = Math.round((getDueDate(tune) - Date.now()) / DAY_MS);
    toast(`✅ ${displayTitle(tune.title)}`, `Prochaine fois dans ${days} j`);
  }
  showReviewScreen();
}
