/* meetingCard.js — 아바타, 모임 썸네일, 상태 배지, 모임 요약 카드 */
/* 지금 보고 있는 화면의 모임(주소에 모임 id가 있을 때)에서 방장이면 왕관을 달아요 */
function isOwnerHere(id){
  try{ const {id:mid} = parseRoute(); const m = mid && state && findMeeting(mid); return !!(m && m.owner===id); }catch(e){ return false; }
}
function avatar(id, size=40, noCrown=false){
  const own = !noCrown && isOwnerHere(id);
  const crown = own ? `<span class="crown" style="width:${Math.max(12,Math.round(size*.5))}px;height:${Math.max(12,Math.round(size*.5))}px">${icon('crown',Math.max(12,Math.round(size*.5)),'fill:#ffc400;stroke:#b8860b;stroke-width:1.6')}</span>` : '';
  if(id==='me' && state.user.photo) return `<div class="av${own?' own':''}" style="width:${size}px;height:${size}px"><img src="${state.user.photo}" alt="">${crown}</div>`;
  const p = PEOPLE[id] || {emoji:'🙂', bg:'#eee'};
  return `<div class="av${own?' own':''}" style="width:${size}px;height:${size}px;background:${p.bg};font-size:${size*.55}px" title="${escapeHtml(personName(id))}">${p.emoji}${crown}</div>`;
}
const avatarStack = (ids, size=26, max=4) => `<div class="avs">${ids.slice(0,max).map(i=>avatar(i,size)).join('')}${ids.length>max?`<div class="av" style="width:${size}px;height:${size}px;background:#eef3f1;font-size:10.5px;font-weight:700;color:var(--sub);border:2px solid #fff;margin-left:-7px">+${ids.length-max}</div>`:''}</div>`;
const THUMB_COLORS = [['#9fe0cb','#5fb8e6'],['#ffd59e','#ff9f80'],['#b8d8ff','#8fb3f0'],['#d3c2ff','#a79cf2'],['#bfe8a8','#6fc7a1'],['#ffc6d6','#f59ab3']];
function emojiForMeeting(m){
  const n = m.name;
  const map = [['피크닉','🧺'],['한강','🧺'],['피자','🍕'],['여행','✈️'],['제주','🏝️'],['영화','🎬'],['송년','🥂'],['파티','🎉'],['등산','⛰️'],['카페','☕'],['스터디','📚'],['밥','🍚'],['술','🍻'],['생일','🎂'],['운동','⚽']];
  for(const [k,e] of map) if(n.includes(k)) return e;
  return '📅';
}
const photoBox = (photo, size, fallback) => photo ? `<div class="pbox" style="width:${size}px;height:${size}px"><img src="${photo}" alt=""></div>` : fallback;
function meetingThumb(m, size=60){
  if(m.photo) return `<div class="thumb pbox" style="width:${size}px;height:${size}px"><img src="${m.photo}" alt=""></div>`;
  const h = [...m.id].reduce((a,c)=>a+c.charCodeAt(0),0) % THUMB_COLORS.length;
  const [a,b] = THUMB_COLORS[h];
  return `<div class="thumb" style="width:${size}px;height:${size}px;background:linear-gradient(135deg,${a},${b});font-size:${size*.48}px">${emojiForMeeting(m)}</div>`;
}
const statusBadge = m => m.status==='done' ? '<span class="badge done">완료</span>' : '<span class="badge">진행 중</span>';

function meetingHeader(m, extra='', actions=''){
  return `<div class="card tint"><div class="mcard">${meetingThumb(m,64)}<div style="flex:1;min-width:0">
    <h3>${escapeHtml(m.name)} ${statusBadge(m)}</h3>
    <div class="meta">${icon('users',14)} ${m.members.length}명 <span style="color:#d0dbd7">|</span> ${icon('cal',14)} ${m.confirmed?`${formatDateDot(m.confirmed.date)} ${formatTime(m.confirmed.time)}`:'일정 조율 중'}</div>
    ${m.place?`<div class="meta">${icon('pin',14)} ${escapeHtml(m.place)}</div>`:''}
    <div class="tiny" style="margin-top:3px">${escapeHtml(m.desc||'')}</div>
  </div>${actions}</div>${extra}</div>`;
}
function meetingInfoCard(m){
  return `<div class="card"><div class="mcard">
    ${photoBox(m.photo,58,`<div class="bigico" style="width:58px;height:58px;border-radius:16px;background:var(--mint-ll);box-shadow:none">${icon('calp',30)}</div>`)}
    <div><h3 style="font-size:16px">${escapeHtml(m.name)}</h3>
    <div class="meta">${m.confirmed?`${formatDateDot(m.confirmed.date)} · ${formatTime(m.confirmed.time)}`:`일정 등록 기간 ${formatDateShort(m.periodStart)} ~ ${formatDateShort(m.periodEnd)}`}</div>
    <div class="meta">${icon('users',14)} ${m.members.length}명</div></div></div></div>`;
}
