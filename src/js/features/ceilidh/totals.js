/** Étiquettes « 6 figures », « 960 mes. », « 4/6 remplies ». */
export function fillTotals({ figureCount, barCount, completeCount }, { figures, bars, complete }) {
  figureCount.textContent = `${figures} figures`;
  barCount.textContent = `${bars} mes.`;
  completeCount.textContent = `${complete}/${figures} remplies`;
}
