/* calendar.js — 한 달 달력(일정 후보 날짜 고르기). uiState.cal = 지금 보고 있는 달 ("2026-12") */
function renderCalendar(ym, clsFn, clickFn){
  const [y,mo] = ym.split('-').map(Number);
  const first = new Date(y, mo-1, 1), start = new Date(y, mo-1, 1 - first.getDay());
  let cells = '';
  for(let i=0;i<42;i++){
    const d = new Date(start); d.setDate(start.getDate()+i);
    if(i>=35 && d.getMonth()!==mo-1) break;
    const s = formatYmd(d), out = d.getMonth()!==mo-1;
    const c = out ? 'out' : clsFn(s);
    const can = !out && c.includes('can');
    const click = can ? `data-d="${s}"${clickFn?` onclick="${clickFn}('${s}')"`:''}` : '';
    cells += `<div class="d ${c} ${s===todayString()?'today':''}" ${click}><span>${d.getDate()}</span></div>`;
  }
  return `<div class="cal"><div class="calhd"><button onclick="moveCalendarMonth(-1)">${icon('back',18)}</button>${y}년 ${mo}월<button onclick="moveCalendarMonth(1)">${icon('chev',18)}</button></div>
    <div class="calg">${WEEKDAYS.map(w=>`<div class="w">${w}</div>`).join('')}${cells}</div></div>`;
}
function moveCalendarMonth(dir){ const [y,m] = uiState.cal.split('-').map(Number); const d = new Date(y, m-1+dir, 1); uiState.cal = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; rerender(); }
