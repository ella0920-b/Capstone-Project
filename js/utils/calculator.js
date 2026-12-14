/* =========================================================
 * calculator.js — 계산만 하는 함수들 (화면 코드 없음)
 *  1) 시간 격자 계산: 30분 칸 번호(시*2 + 0|1), 가능 시간 정리, 가장 많이 겹치는 시간
 *  2) 날짜별 참여 인원 세기
 *  3) 정산 계산: 지출마다 부담자를 따로 두고, 원 단위로 정확히 나눈 뒤 최소 송금 목록을 만듦
 *     - 나누어떨어지지 않는 금액은 앞사람부터 1원씩 더 부담 (합계는 항상 총액과 같아요)
 * ========================================================= */
/* 시간 격자: 30분 단위 칸 번호 = 시*2 + (0|1). 09:00~23:00 */
const GRID_START_HOUR = 9, GRID_END_HOUR = 23, SLOTS = Array.from({length:(GRID_END_HOUR-GRID_START_HOUR)*2}, (_,i)=>GRID_START_HOUR*2+i);
const slotToTime = i => `${String(Math.floor(i/2)).padStart(2,'0')}:${i%2?'30':'00'}`;
function normalizeAvailability(a, cands){                    // DB 행 → {dates, time, slots:{날짜:[칸번호]}}
  const slots = {};
  Object.entries(a.slots||{}).forEach(([d,arr])=>{ if(cands.includes(d) && Array.isArray(arr)){ const v = arr.filter(n=>SLOTS.includes(n)).sort((x,y)=>x-y); if(v.length) slots[d] = v; } });
  const t0 = /^\d\d:\d\d$/.test(a.time||'') ? (+a.time.slice(0,2))*2 + (a.time.slice(3)==='30'?1:0) : 28;
  (a.dates||[]).forEach(d=>{ if(cands.includes(d) && !slots[d]) slots[d] = SLOTS.filter(i=>i>=t0 && i<t0+6); });   // 예전 방식(날짜+시작시각만 제출)은 시작시각부터 3시간 가능으로 간주
  return {dates:Object.keys(slots).sort(), time:a.time, slots};
}
function groupConsecutive(arr){                            // [18,19,20,24] → [[18,21],[24,25]]
  const out = []; (arr||[]).forEach(n=>{ const l = out[out.length-1]; l && l[1]===n ? l[1]=n+1 : out.push([n,n+1]); }); return out;
}
const formatSlotRange = ([a,b]) => `${formatTime(slotToTime(a))} ~ ${formatTime(slotToTime(b))}`;
function findBestTimeRange(m, date){                  // 그 날짜에 가장 많은 사람이 겹치는 가장 긴 시간대
  const cnt = SLOTS.map(i=>m.members.filter(k=>m.avail[k]?.slots[date]?.includes(i)).length), mx = Math.max(...cnt);
  if(!mx) return null;
  let best = null, st = -1;
  for(let j=0;j<=cnt.length;j++){
    if(j<cnt.length && cnt[j]===mx){ if(st<0) st = j; }
    else if(st>=0){ if(!best || j-st > best[1]-best[0]) best = [st,j]; st = -1; }
  }
  return {start:SLOTS[best[0]], end:SLOTS[best[1]-1]+1, n:mx};
}

/* 날짜별로 가능하다고 한 사람 수 */
function countByDate(m){ return m.candidates.map(s=>({s, n:m.members.filter(k=>m.avail[k]?.dates.includes(s)).length})); }

/* "19:30" → 칸 번호 */
const timeToSlot = t => { const [h,mm] = t.split(':').map(Number); return h*2 + (mm>=30?1:0); };

/* 개인별 정산 계산: 부담 금액(owed), 실제 결제 금액(paid), 최소 송금 목록(tx) */
function calculateSettlement(m){
  const rows = {}; m.members.forEach(k=>rows[k]={id:k, parts:[], owed:0, paid:0});
  /* 모임을 나간 사람은 정산에서 제외: 부담자에서 빼고, 나간 사람이 결제한 지출은 계산하지 않아요 */
  const live = new Set(m.members);
  m.expenses.map(e=>({...e, participants:e.participants.filter(p=>live.has(p))})).filter(e=>live.has(e.payer)).forEach(e=>{
    const n = e.participants.length; if(!n) return;
    const base = Math.floor(e.amount/n), r = e.amount - base*n;
    e.participants.forEach((p,i)=>{ const s = base + (i<r?1:0); if(!rows[p]) rows[p]={id:p,parts:[],owed:0,paid:0}; rows[p].parts.push(s); rows[p].owed += s; });
    if(!rows[e.payer]) rows[e.payer]={id:e.payer,parts:[],owed:0,paid:0}; rows[e.payer].paid += e.amount;
  });
  const list = Object.values(rows).map(r=>({...r, net:r.paid-r.owed}));
  const cred = list.filter(r=>r.net>0).map(r=>({id:r.id,v:r.net})).sort((a,b)=>b.v-a.v);
  const debt = list.filter(r=>r.net<0).map(r=>({id:r.id,v:-r.net})).sort((a,b)=>b.v-a.v);
  const tx = []; let i=0,j=0;
  while(i<debt.length && j<cred.length){ const v = Math.min(debt[i].v, cred[j].v); if(v>0) tx.push({from:debt[i].id,to:cred[j].id,v}); debt[i].v-=v; cred[j].v-=v; if(!debt[i].v) i++; if(!cred[j].v) j++; }
  return {list, tx};
}
