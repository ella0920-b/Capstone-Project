/* schedule.js — 일정 후보 설정, 개인별 가능 시간(드래그), 공통 일정 확인, 최종 확정 */
/* 8. 일정 후보 설정 */
screens.candidates = id => { const m = findMeeting(id); if(!m) return notFound();
  if(!uiState.cal || uiState.calFor!=='c'+id){ uiState.cal = m.periodStart.slice(0,7); uiState.calFor = 'c'+id; uiState.cands = [...m.candidates]; uiState.rs = null; }
  const cls = s => { if(s<m.periodStart || s>m.periodEnd) return 'dis'; return 'can ' + (uiState.cands.includes(s)?'sel':'') + (uiState.rs===s?' rs':''); };
  const sorted = uiState.cands.slice().sort();
  return `<div class="screen">${pageHeader({title:'일정 후보 설정', back:'#/meeting/'+m.id, center:true})}
  ${meetingHeader(m)}
  <div class="card"><div class="sec"><span class="bar"></span>일정 후보 설정</div>
   <p class="muted" style="font-size:12.5px;margin:-6px 0 12px">일정 등록 기간(${formatDateShort(m.periodStart)} ~ ${formatDateShort(m.periodEnd)}) 중 모임에서 논의할 날짜를 선택하세요!</p>
   <div class="rangehint">${uiState.rs?`<b>${formatDateKo(uiState.rs)}</b> 시작 · 끝나는 날짜를 눌러주세요 <button class="linkbtn" onclick="uiState.rs=null;rerender()">취소</button>`:'시작 날짜를 누르고 <b>끝 날짜를 누르거나</b>, 눌러서 <b>드래그</b>하면 기간이 한 번에 선택돼요'}</div>
   <div class="rangecal">${renderCalendar(uiState.cal, cls, null)}</div>
   <div class="legend"><span><i style="background:var(--mint)"></i>선택한 날짜</span><span><i style="background:#e3ebe8"></i>등록 기간 외</span></div></div>
  <div class="card"><div class="between" style="margin-bottom:10px"><b style="font-size:14px">선택한 날짜 (${sorted.length}개)</b>
   ${sorted.length?`<button class="mini" onclick="uiState.cands=[];rerender()">${icon('trash',13)} 전체 삭제</button>`:''}</div>
   <div class="chips">${sorted.length?sorted.map(s=>`<span class="chip">${formatDateKo(s)}<button class="x" onclick="toggleCand('${s}')">${icon('x',13)}</button></span>`).join(''):'<span class="tiny">달력에서 날짜를 눌러 후보를 추가하세요</span>'}</div></div>
  <button class="btn p" ${sorted.length?'':'disabled'} onclick="saveCands('${m.id}')">${icon('check',18)} 일정 후보 등록하기</button>
  </div>${bottomNav('meet')}`;
};
/* 기간 선택: ① 시작일 탭 → 종료일 탭 ② 시작일에서 눌러서 종료일까지 드래그 */
function addCandRange(a,b,m){
  if(a>b) [a,b]=[b,a];
  const d = new Date(a+'T00:00:00'), end = new Date(b+'T00:00:00');
  for(; d<=end; d.setDate(d.getDate()+1)){ const s = formatYmd(d); if(s>=m.periodStart && s<=m.periodEnd && !uiState.cands.includes(s)) uiState.cands.push(s); }
}
(function(){
  let from = null, last = null, moved = false;
  const cellAt = (x,y) => { const el = document.elementFromPoint(x,y); const c = el && el.closest && el.closest('.rangecal .d[data-d]'); return c ? c.dataset.d : null; };
  const paint = () => {
    document.querySelectorAll('.rangecal .d.rng').forEach(e=>e.classList.remove('rng'));
    if(!from || !last) return; const lo = from<last?from:last, hi = from<last?last:from;
    document.querySelectorAll('.rangecal .d[data-d]').forEach(e=>{ if(e.dataset.d>=lo && e.dataset.d<=hi) e.classList.add('rng'); });
  };
  document.addEventListener('pointerdown', e=>{
    const c = e.target.closest && e.target.closest('.rangecal .d[data-d]'); if(!c) return;
    from = last = c.dataset.d; moved = false;
  });
  document.addEventListener('pointermove', e=>{
    if(!from) return; const s = cellAt(e.clientX, e.clientY); if(!s || s===last) return;
    last = s; if(s!==from) moved = true; paint();
  });
  const finish = e=>{
    if(!from) return; const a = from, b = last; from = last = null; paint();
    const m = findMeeting(parseRoute().id); if(!m) return;
    if(moved && a!==b){ addCandRange(a,b,m); uiState.rs = null; }
    else if(uiState.rs && uiState.rs!==a){ addCandRange(uiState.rs,a,m); uiState.rs = null; }
    else if(uiState.rs===a){ if(!uiState.cands.includes(a)) uiState.cands.push(a); uiState.rs = null; }
    else if(uiState.cands.includes(a)){ uiState.cands.splice(uiState.cands.indexOf(a),1); }
    else uiState.rs = a;
    rerender();
  };
  document.addEventListener('pointerup', finish);
  document.addEventListener('pointercancel', ()=>{ from = last = null; paint(); });
})();
function toggleCand(s){ const i = uiState.cands.indexOf(s); i<0 ? uiState.cands.push(s) : uiState.cands.splice(i,1); rerender(); }
function saveCands(id){
  const m = findMeeting(id); m.candidates = uiState.cands.slice().sort();
  for(const k in m.avail) m.avail[k] = normalizeAvailability(m.avail[k], m.candidates);
  addNotice('schedule', `「${m.name}」 일정 후보가 등록됐어요`, `${m.candidates.length}개의 날짜 중 가능한 날을 선택해주세요`, '#/avail/'+m.id);
  save(); uiState.calFor = null; showToast('일정 후보가 참여자들에게 공유되었어요!'); goTo('#/avail/'+id);
}

/* 9. 개인별 가능 시간 입력 (날짜 × 시간 격자를 드래그해서 칠하기) */
const DATES_PER_PAGE = 5;                                         // 한 화면에 보이는 날짜 열 수
function slotKey(d,i){ return d+'|'+i; }
screens.avail = id => { const m = findMeeting(id); if(!m) return notFound();
  if(!m.candidates.length) return screens.candidates(id);
  if(uiState.calFor!=='a'+id){
    uiState.sset = new Set(); Object.entries(m.avail.me?.slots||{}).forEach(([d,a])=>a.forEach(i=>uiState.sset.add(slotKey(d,i))));
    uiState.apage = 0; uiState.calFor = 'a'+id; }
  const cands = m.candidates, pages = Math.ceil(cands.length/DATES_PER_PAGE); uiState.apage = Math.min(uiState.apage||0, pages-1);
  const cols = cands.slice(uiState.apage*DATES_PER_PAGE, uiState.apage*DATES_PER_PAGE+DATES_PER_PAGE);
  const head = cols.map(d=>`<div class="th" onclick="toggleDay('${d}')"><b>${formatDateShort(d)}</b>(${WEEKDAYS[parseDate(d).getDay()]})</div>`).join('');
  let body = '';
  for(let h=GRID_START_HOUR; h<GRID_END_HOUR; h++){
    body += `<div class="tl">${String(h).padStart(2,'0')}</div>` + cols.map(d=>`<div class="hb">${[0,1].map(k=>{ const i = h*2+k; return `<i data-d="${d}" data-s="${i}" class="${uiState.sset.has(slotKey(d,i))?'on':''}"></i>`; }).join('')}</div>`).join('');
  }
  return `<div class="screen room avl">${pageHeader({title:'내 일정 등록', back:(m.owner==='me'?'#/candidates/':'#/meeting/')+m.id, bell:false, center:true})}
  ${meetingHeader(m)}
  <div class="card"><div class="sec">${icon('cal',18,'color:var(--mint)')} 개인별 가능 시간 입력</div>
   ${m.owner==='me'?`<button class="mini" style="margin:0 0 8px" onclick="goTo('#/candidates/${m.id}')">${icon('cal',13)} 후보 날짜 다시 선택</button>`:''}
   <p class="muted" style="font-size:12px;line-height:1.4;margin:-2px 0 8px">참석할 수 있는 시간을 드래그해서 색칠하세요. 날짜(맨 위)를 누르면 그 날 전체를 칠하거나 지워요.</p>
   ${pages>1?`<div class="tgnav"><button ${uiState.apage<=0?'disabled':''} onclick="uiState.apage--;rerender()">${icon('back',18)}</button><span class="tiny">${uiState.apage+1} / ${pages} · 후보 날짜 ${cands.length}개</span><button ${uiState.apage>=pages-1?'disabled':''} onclick="uiState.apage++;rerender()">${icon('chev',18)}</button></div>`:''}
   <div class="tg" id="tg" style="grid-template-columns:26px repeat(${cols.length},1fr)"><div></div>${head}${body}</div>
   <div class="legend" style="justify-content:space-between;align-items:center"><span style="display:flex;gap:12px"><span><i style="background:var(--mint);border-radius:3px"></i>참석 가능</span><span><i style="background:#e6e6e6;border-radius:3px"></i>참석 불가</span></span>
    <button class="mini" onclick="clearSlots()">${icon('trash',13)} 전체 해제</button></div>
  </div>
  ${isClosed(m)?`<button class="btn p big" disabled>일정 입력이 마감되었어요</button>`:`<button class="btn p big" onclick="submitAvail('${m.id}')">${icon('check',20)} 제출하기</button>`}
  ${m.avail.me?`<button class="demo" onclick="goTo('#/common/${m.id}')">공통 일정 확인하러 가기 →</button>`:''}
  </div>${bottomNav('meet')}`;
};
function slotsObj(cands){ const o = {}; cands.forEach(d=>{ const a = SLOTS.filter(i=>uiState.sset.has(slotKey(d,i))); if(a.length) o[d] = a; }); return o; }
function availSummary(cands){
  const o = slotsObj(cands), ds = Object.keys(o);
  if(!ds.length) return '<span class="tiny">참석 가능한 시간이 없으면 그대로 제출해도 괜찮아요</span>';
  return `<div style="display:flex;flex-direction:column;gap:6px">${cands.map(d=>o[d]
    ? `<div class="row" style="gap:8px;font-size:12.5px;align-items:flex-start"><b style="flex:none;width:78px">${formatDateKo(d)}</b><span>${groupConsecutive(o[d]).map(formatSlotRange).join(', ')}</span></div>`
    : `<div class="row" style="gap:8px;font-size:12.5px"><b style="flex:none;width:78px;color:var(--sub2)">${formatDateKo(d)}</b><span class="tiny">참석 불가</span></div>`).join('')}</div>`;
}
function toggleDay(d){ const full = SLOTS.every(i=>uiState.sset.has(slotKey(d,i))); SLOTS.forEach(i=>full ? uiState.sset.delete(slotKey(d,i)) : uiState.sset.add(slotKey(d,i))); rerender(); }
function clearSlots(){ uiState.sset.clear(); rerender(); }
/* 드래그 칠하기: 처음 누른 칸이 비어 있으면 '칠하기', 칠해져 있으면 '지우기' 모드로 지나가는 칸에 적용 */
let drag = null;
function paintCell(el){
  if(!el || !el.dataset || !el.dataset.s) return;
  const k = slotKey(el.dataset.d, +el.dataset.s);
  if(drag.on){ uiState.sset.add(k); el.classList.add('on'); } else { uiState.sset.delete(k); el.classList.remove('on'); }
}
function cellAt(x,y){ const e = document.elementFromPoint(x,y); return e && e.closest ? e.closest('#tg i[data-s]') : null; }
document.addEventListener('pointerdown', e=>{
  const c = e.target.closest && e.target.closest('#tg i[data-s]'); if(!c) return;
  e.preventDefault();
  drag = {on: !c.classList.contains('on'), x:e.clientX, y:e.clientY}; paintCell(c);
});
document.addEventListener('pointermove', e=>{
  if(!drag) return;
  const n = Math.max(1, Math.ceil(Math.hypot(e.clientX-drag.x, e.clientY-drag.y)/6));   // 빠르게 움직여도 중간 칸이 빠지지 않게 보간
  for(let i=1;i<=n;i++) paintCell(cellAt(drag.x+(e.clientX-drag.x)*i/n, drag.y+(e.clientY-drag.y)*i/n));
  drag.x = e.clientX; drag.y = e.clientY;
});
function endDrag(){ if(!drag) return; drag = null; const m = findMeeting(parseRoute().id); const el = qs('#aSum'); if(m && el) el.innerHTML = availSummary(m.candidates); }
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);
function submitAvail(id){ const m0 = findMeeting(id); if(m0 && isClosed(m0)) return showToast('일정 입력 마감시간이 지나 제출할 수 없어요.'); const m = findMeeting(id), slots = slotsObj(m.candidates), dates = Object.keys(slots).sort();
  const time = dates.length ? slotToTime(slots[dates[0]][0]) : '14:00';
  m.avail.me = {dates, time, slots}; save(); uiState.calFor = null; showToast('가능한 시간이 모임에 제출되었어요!'); goTo('#/common/'+id); }

/* 10. 공통 일정 확인 */
screens.common = id => { const m = findMeeting(id); if(!m) return notFound();
  if(!m.candidates.length) return screens.candidates(id);
  const cs = countByDate(m), tot = m.members.length, max = Math.max(...cs.map(c=>c.n));
  const all = cs.filter(c=>c.n===tot);
  const unsubmitted = m.members.filter(k=>!m.avail[k]);
  /* 가장 많은 사람이 겹치는 날짜들 중에서 ①가장 빠른 것 ②겹치는 시간이 가장 긴 것 */
  const wins = cs.map(c=>({s:c.s, w:findBestTimeRange(m, c.s)})).filter(x=>x.w);
  const topN = Math.max(0, ...wins.map(x=>x.w.n));
  const elig = wins.filter(x=>x.w.n===topN).sort((a,b)=>a.s.localeCompare(b.s) || a.w.start-b.w.start);
  const longest = elig.slice().sort((a,b)=>(b.w.end-b.w.start)-(a.w.end-a.w.start) || a.s.localeCompare(b.s))[0];
  const same = elig.length && elig[0].s===longest.s && elig[0].w.start===longest.w.start && elig[0].w.end===longest.w.end;
  const opts = !elig.length ? [] : same ? [{k:'early', label:'가장 빨리 볼 수 있고, 가장 오래 만날 수 있는 날', x:elig[0]}]
    : [{k:'early', label:'가장 빨리 볼 수 있는 날', x:elig[0]}, {k:'long', label:'가장 오래 만날 수 있는 날', x:longest}];
  const usedDates = opts.map(o=>o.x.s);
  const others = wins.filter(x=>!usedDates.includes(x.s)).sort((a,b)=>b.w.n-a.w.n || a.s.localeCompare(b.s));
  const ok = uiState.opt || '';
  let selKey = ok, selDate = null, selTime = null;
  if(ok==='custom'){ selDate = uiState.cd && m.candidates.includes(uiState.cd) ? uiState.cd : m.candidates[0]; selTime = uiState.ct || '14:00'; }
  else if(ok.startsWith('d:') && wins.find(x=>x.s===ok.slice(2))){ const x = wins.find(x=>x.s===ok.slice(2)); selDate = x.s; selTime = slotToTime(x.w.start); }
  else { const o = opts.find(o=>o.k===ok) || opts[0]; if(o){ selKey = o.k; selDate = o.x.s; selTime = slotToTime(o.x.w.start); } else selKey = ''; }
  uiState.opt = selKey; uiState.pick = selDate; uiState.pickTime = selTime; uiState.pickFor = id;
  /* 고른 날짜·시간을 참여자별 일정표에도 표시 (해당 날짜가 있는 쪽으로 자동 이동) */
  if(selDate){
    const sl = timeToSlot(selTime), x = wins.find(x=>x.s===selDate && x.w.start<=sl && sl<x.w.end), key = id+'|'+selDate+'|'+selTime;
    uiState.hl = {for:id, d:selDate, from:sl, to:x ? x.w.end : sl+1};
    if(uiState.hlKey!==key){ uiState.hlKey = key; const i = m.candidates.indexOf(selDate); if(i>=0) uiState.cpage = Math.floor(i/DATES_PER_PAGE); uiState.cpFor = id; }
  } else uiState.hl = null;
  const cd = uiState.cd && m.candidates.includes(uiState.cd) ? uiState.cd : (selDate || m.candidates[0]), ct = uiState.ct || selTime || '14:00';
  const canConfirm = !!selDate;
  const durTxt = w => { const d = (w.end-w.start)/2, h = Math.floor(d); return (h?h+'시간':'') + (d%1?(h?' ':'')+'30분':''); };
  const cols = `grid-template-columns:repeat(${Math.min(cs.length,5)},1fr)`;
  return `<div class="screen">${pageHeader({title:'공통 일정 확인', back:'#/meeting/'+m.id, center:true})}
  ${meetingHeader(m)}
  <div class="card">   <b style="font-size:13px">${icon('cal',15,'color:var(--mint);vertical-align:-3px')} 날짜별 참여 현황</b>
   <div class="cntrow" style="${cols};margin-top:10px">${cs.map(c=>`<div class="cntcell ${c.n===tot?'all':''}"><small>${formatDateShort(c.s)}<br>(${WEEKDAYS[parseDate(c.s).getDay()]})</small><b>${c.n}명</b>${c.n===tot?'<span class="badge nodot" style="margin-top:5px;font-size:10px">모두 가능</span>':''}</div>`).join('')}</div>
</div>
  <div class="card"><div class="between" style="margin-bottom:8px"><div class="sec" style="font-size:13.5px;margin:0">${icon('users',16,'color:var(--mint)')} 참여자별 일정표</div>
   <button class="chip" style="height:26px;font-size:11.5px" onclick="goTo('#/avail/${m.id}')">내 시간 수정 ${icon('chev',12)}</button></div>
   <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin:-2px 0 8px"><p class="muted" style="font-size:12px;line-height:1.4;margin:0">선택한 시간이 겹칠수록 진하게 표시돼요.</p>
   <button class="chip" id="refbtn" style="height:26px;font-size:11.5px;flex:none" onclick="refreshSchedule('${m.id}')">${icon('refresh',12)} 새로고침</button></div>
   ${heatGrid(m)}
   ${unsubmitted.length?`<p class="tiny center" style="margin-top:8px">아직 제출하지 않은 사람: ${unsubmitted.map(personName).map(escapeHtml).join(', ')}</p>
   ${!window.CLOUD && unsubmitted.some(k=>k!=='me')?`<button class="demo" onclick="fillDemoVotes('${m.id}')">시연용: 제출 안 한 가상 친구들의 가능 시간 채우기</button>`:''}`:''}</div>
  <div class="card tint"><div class="between"><b style="font-size:13.5px">${icon('checkC',16,'color:var(--mint);vertical-align:-3px')} 공통 가능 날짜</b></div>
   ${opts.length?`<p class="tiny" style="margin:6px 0 10px">${topN===tot?'모든 참여자가':`가장 많은 ${topN}명이`} 겹치는 시간 기준이에요. 선택하면 그 일정으로 확정돼요.</p>
   <div class="picks">${opts.map(o=>`<button class="pickopt ${selKey===o.k?'on':''}" onclick="pickOpt('${o.k}')"><span class="tiny">${o.label}</span>
    <b class="pl">${formatDateKo(o.x.s)} ${formatTime(slotToTime(o.x.w.start))}</b>
    <span class="tiny">${formatSlotRange([o.x.w.start,o.x.w.end])} · ${durTxt(o.x.w)} · ${o.x.w.n}명</span></button>`).join('')}</div>`
   :`<p class="tiny" style="margin:10px 0 4px">아직 가능한 시간을 제출한 사람이 없어요.</p>`}
   ${others.length?`<button class="morebtn" onclick="uiState.more=!uiState.more;rerender()">${uiState.more?'접기':'다른 날짜 더보기'} <span style="display:inline-block;transform:rotate(${uiState.more?-90:90}deg)">${icon('chev',13)}</span></button>
   ${uiState.more?`<div class="picks" style="margin-top:6px">${others.map(x=>`<button class="pickopt sm ${selKey==='d:'+x.s?'on':''}" onclick="pickOpt('d:${x.s}')"><b class="pl">${formatDateKo(x.s)} ${formatTime(slotToTime(x.w.start))}</b>
    <span class="tiny">${formatSlotRange([x.w.start,x.w.end])} · ${durTxt(x.w)} · ${x.w.n}명 가능</span></button>`).join('')}</div>`:''}`:''}
   <div class="hr"></div>
   <b style="font-size:12.5px">직접 선택하기</b>
   <div class="row" style="gap:8px;margin-top:8px"><select class="inp sel" onchange="setCustom()" aria-label="날짜">${m.candidates.map(d=>`<option value="${d}" ${d===cd?'selected':''}>${formatDateKo(d)}</option>`).join('')}</select>
    <select class="inp sel" onchange="setCustom()" aria-label="시간">${SLOTS.map(i=>{ const t = slotToTime(i); return `<option value="${t}" ${t===ct?'selected':''}>${formatTime(t)}</option>`; }).join('')}</select></div>
   ${selKey==='custom'?`<div style="margin-top:10px;font-size:13.5px">${pickSum(m)}</div>`:`<p class="tiny" style="margin-top:6px">날짜와 시간을 고르면 그 일정으로 확정할 수 있어요</p>`}</div>
  ${m.owner==='me'?`<button class="btn p" ${canConfirm?'':'disabled'} onclick="confirmDate('${m.id}')">${icon('check',18)} 이 날짜로 일정 확정하기</button>`:`<p class="tiny center" style="margin-top:10px">${icon('info',13,'vertical-align:-2px')} 최종 일정은 모임 방장이 확정해요.</p>`}
  </div>${bottomNav('meet')}`;
};
/* 참여자별 일정표: 날짜×시간 격자. 칸마다 가능한 사람 수만큼 민트색이 겹쳐 진해져요 */
async function refreshSchedule(id){
  const b = document.getElementById('refbtn'); if(b){ b.disabled = true; b.style.opacity = '.6'; }
  try{ if(window.refreshMeetings) await window.refreshMeetings(); }catch(e){ console.error(e); showToast('새로고침에 실패했어요. 네트워크를 확인해주세요.'); rerender(); return; }
  rerender();
  const m = findMeeting(id); if(!m) return;
  const n = m.members.filter(k=>m.avail[k]).length, t = new Date();
  showToast(`${String(t.getHours()).padStart(2,'0')}:${String(t.getMinutes()).padStart(2,'0')} 기준 · ${m.members.length}명 중 ${n}명이 제출했어요`);
}
function pickWho(k){ uiState.hw = (k && uiState.hw===k) ? null : k; rerender(); }
function heatGrid(m){
  const tot = Math.max(1, m.members.length), cands = m.candidates, pages = Math.ceil(cands.length/DATES_PER_PAGE);
  if(uiState.cpFor!==m.id){ uiState.cpFor = m.id; uiState.cpage = 0; }
  uiState.cpage = Math.min(uiState.cpage||0, pages-1);
  const cols = cands.slice(uiState.cpage*DATES_PER_PAGE, uiState.cpage*DATES_PER_PAGE+DATES_PER_PAGE);
  if(uiState.hwFor!==m.id){ uiState.hwFor = m.id; uiState.hw = null; }
  const only = m.members.includes(uiState.hw) ? uiState.hw : null;
  const pool = only ? [only] : m.members, den = only ? 1 : tot;
  const who = (d,i)=>pool.filter(k=>m.avail[k]?.slots[d]?.includes(i));
  const hl = uiState.hl && uiState.hl.for===m.id ? uiState.hl : null;
  const head = cols.map(d=>`<div class="th${hl&&hl.d===d?' hlh':''}" style="cursor:default"><b>${formatDateShort(d)}</b>(${WEEKDAYS[parseDate(d).getDay()]})</div>`).join('');
  let body = '';
  for(let h=GRID_START_HOUR; h<GRID_END_HOUR; h++){
    body += `<div class="tl">${String(h).padStart(2,'0')}</div>` + cols.map(d=>`<div class="hb">${[0,1].map(k=>{ const i = h*2+k, w = who(d,i);
      const on = hl && hl.d===d && i>=hl.from && i<hl.to;
      const st = on ? `background:rgba(255,196,0,${(.45+.55*w.length/den).toFixed(2)})` : w.length ? `background:rgba(69,201,167,${(.14+.86*w.length/den).toFixed(2)})` : '';
      return `<i class="${on?'hl':''}" style="${st}" title="${w.length?escapeHtml(w.map(personName).join(', ')):''}"></i>`; }).join('')}</div>`).join('');
  }
  const chips = `<div class="hwrow"><button class="hwc ${only?'':'on'}" onclick="pickWho(null)">전체</button>${m.members.map(k=>`<button class="hwc ${only===k?'on':''}" onclick="pickWho('${k}')">${avatar(k,22)}<span>${escapeHtml(personName(k))}</span>${m.avail[k]?'':'<small>미제출</small>'}</button>`).join('')}</div>`;
  const nav = pages>1 ? `<div class="tgnav"><button ${uiState.cpage<=0?'disabled':''} onclick="uiState.cpage--;rerender()">${icon('back',18)}</button><span class="tiny">${uiState.cpage+1} / ${pages} · 후보 날짜 ${cands.length}개</span><button ${uiState.cpage>=pages-1?'disabled':''} onclick="uiState.cpage++;rerender()">${icon('chev',18)}</button></div>` : '';
  const legend = only
    ? `<div class="legend heat"><span><i style="background:var(--mint);border-radius:3px"></i>${escapeHtml(personName(only))}님 가능</span><span><i style="background:#f4f4f4;border-radius:3px"></i>없음</span></div>`
    : `<div class="legend heat"><span>1명</span><i class="bar" style="background:linear-gradient(90deg,rgba(69,201,167,${(.14+.86/tot).toFixed(2)}),rgba(69,201,167,1))"></i><span>${tot}명 모두</span><span style="margin-left:8px"><i style="background:#f4f4f4;border-radius:3px"></i>없음</span></div>`;
  const hlLegend = hl ? `<div class="legend heat" style="margin-top:6px"><span><i class="hlsw"></i>${formatDateKo(hl.d)} ${slotToTime(hl.from)} 선택한 일정</span></div>` : '';
  return `${chips}${nav}<div class="tg heat" style="grid-template-columns:26px repeat(${cols.length},1fr)"><div></div>${head}${body}</div>${hlLegend}`;
}
function pickSum(m){ const tot = m.members.length, n = m.members.filter(k=>m.avail[k]?.slots[uiState.pick]?.includes(timeToSlot(uiState.pickTime))).length;
  return `${icon('cal',15,'vertical-align:-2px;color:var(--sub)')} <b>${formatDateKo(uiState.pick)} ${formatTime(uiState.pickTime)}</b> <span class="tiny">(${n===tot?'모든 참여자 가능':`${tot}명 중 ${n}명 가능`})</span>`; }
function pickOpt(k){ uiState.opt = k; rerender(); }
function setCustom(){ const [d,t] = document.querySelectorAll('select.sel'); uiState.cd = d.value; uiState.ct = t.value; uiState.opt = 'custom'; rerender(); }
function setDsort(k){ uiState.dsort = k; uiState._dsl = 0; rerender(); }
function pickD(s){ const d = qs('#dchips'); uiState._dsl = d ? d.scrollLeft : null; uiState.pick = s; uiState._pt = 0; rerender(); }
function pickT(t){ uiState.pickTime = t; uiState._pt = 1; document.querySelectorAll('#tchips .tchip').forEach(b=>b.classList.toggle('on', b.dataset.t===t)); const m = findMeeting(parseRoute().id); if(m) qs('#pickSum').innerHTML = pickSum(m); }
function confirmDate(id){ const m = findMeeting(id); if(!m || m.owner!=='me') return showToast('일정 확정은 방장만 할 수 있어요.'); m.confirmed = {date:uiState.pick, time:uiState.pickTime}; uiState._pt = 0; save(); goTo('#/confirmed/'+id); }

/* 11. 최종 일정 확정 */
screens.confirmed = id => { const m = findMeeting(id); if(!m) return notFound();
  if(!m.confirmed) return screens.common(id);
  const ok = m.members.filter(k=>!m.avail[k] || m.avail[k].dates.includes(m.confirmed.date));
  const allOk = ok.length===m.members.length;
  return `<div class="screen">${pageHeader({title:'확정된 일정', back:'#/meeting/'+m.id, center:true})}
  ${meetingHeader(m)}
  <div class="card center"><div class="okcircle" style="width:46px;height:46px;margin:0 auto">${icon('check',24,'stroke-width:3')}</div>
   <b style="display:block;font-size:16.5px;margin-top:10px">최종 일정이 확정되었습니다!</b>
   <p class="muted" style="font-size:12.5px;margin-top:5px">모든 참여자와 함께하는 ${escapeHtml(m.name)},<br>이제 곧 만나요!</p></div>
  <div class="card"><div class="sec" style="font-size:14px"><span class="bar"></span>선택 일정 확인</div>
   <div style="background:var(--mint-ll);border-radius:14px;padding:13px 14px">
    <div class="row" style="font-weight:700">${icon('cal',17,'color:var(--mint)')} ${parseDate(m.confirmed.date).getFullYear()}년 ${formatDateKo(m.confirmed.date)} ${formatTime(m.confirmed.time)}</div>
    <div class="row" style="margin-top:7px;font-size:13.5px">${icon('pin',17,'color:var(--mint)')} ${escapeHtml(m.place||'장소 미정')}</div></div></div>
  <div class="card"><div class="sec" style="font-size:14px"><span class="bar"></span>참여 현황</div>
   <div class="members">${m.members.map(k=>`<div><div class="mwrap">${avatar(k,52)}${ok.includes(k)?`<span class="okb" style="top:auto;bottom:-2px">${icon('check',11,'stroke-width:3')}</span>`:''}</div><div class="nm">${escapeHtml(personName(k))}</div></div>`).join('')}</div>
   <div class="chip" style="width:100%;justify-content:center;margin-top:12px">${icon('checkC',15)} ${allOk?`${m.members.length}명 모두 참석 가능합니다!`:`${m.members.length}명 중 ${ok.length}명 참석 가능`}</div></div>
  <button class="btn p" onclick="finalize('${m.id}')">확정 완료</button>
  <button class="btn o" onclick="changeDate('${m.id}')">${icon('refresh',17)} 일정 변경</button>
  <p class="tiny center" style="margin-top:10px">${icon('info',13,'vertical-align:-2px')} 일정이 확정되어 모든 참여자에게 공유되었습니다.</p>
  </div>${bottomNav('meet')}`;
};
function finalize(id){ const m = findMeeting(id);
  if(!m._notified){ addNotice('schedule', `「${m.name}」 일정이 확정됐어요`, `${formatDateKo(m.confirmed.date)} ${formatTime(m.confirmed.time)}`, '#/meeting/'+m.id); m._notified = true;
    m.chat.push({who:'sys', text:`📅 일정이 ${formatDateKo(m.confirmed.date)} ${formatTime(m.confirmed.time)}로 확정되었어요.`, t:Date.now()}); }
  save(); showToast('일정이 저장되었어요!'); goTo('#/meeting/'+id);
}
function changeDate(id){ const m = findMeeting(id); m.confirmed = null; m._notified = false; save(); showToast('일정을 다시 조율해요.'); goTo('#/common/'+id); }


/* 시연용 버튼: 아직 제출하지 않은 "가상 친구"의 가능 시간을 임의로 채워서, 여러 사람이 투표한 결과 계산을 볼 수 있게 해요.
 * (실제 친구의 투표가 아니에요. 진짜 여러 명이 함께 쓰려면 서버가 필요해요.) */
function fillDemoVotes(id){
  const m = findMeeting(id), fakes = m.members.filter(k=>k!=='me' && !m.avail[k]);
  fakes.forEach((k, n)=>{
    const slots = {};
    m.candidates.forEach((d, di)=>{
      if((di + n) % 3 === 2) return;                       // 일부 날짜는 참석 불가로 비워 둠
      const start = (11 + ((di + n) % 4) * 2) * 2;         // 11시, 13시, 15시, 17시 중 하나에서 시작
      slots[d] = SLOTS.filter(i=>i>=start && i<start+8);   // 4시간 동안 가능
    });
    m.avail[k] = normalizeAvailability({slots}, m.candidates);
  });
  save(); showToast(`${fakes.map(personName).join(', ')}님의 가능 시간을 채웠어요 (시연용)`); rerender();
}
