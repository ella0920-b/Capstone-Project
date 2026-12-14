/* home.js — 홈, 알림 목록, 초대 코드 입력창 */
/* 1. 메인 홈 */
screens.home = () => {
  const latest = state.notices.find(n=>!n.read);
  const upcoming = myMeetings().filter(m=>m.confirmed && m.status==='active' && m.confirmed.date>=todayString()).sort((a,b)=>a.confirmed.date.localeCompare(b.confirmed.date))[0];
  const recent = myMeetings().slice().sort((a,b)=>b.createdAt-a.createdAt).slice(0,2);
  let up = `<div class="empty" style="padding:14px"><div class="muted">확정된 약속이 아직 없어요</div></div>`;
  if(upcoming){
    const d = parseDate(upcoming.confirmed.date), dd = Math.round((d - parseDate(todayString()))/864e5);
    up = `<button class="listitem" onclick="goTo('#/meeting/${upcoming.id}')">
      <div class="dbox"><small>${d.getMonth()+1}월</small><b>${d.getDate()}일</b><small>(${WEEKDAYS[d.getDay()]})</small></div>
      <div style="flex:1;min-width:0"><b style="font-size:14.5px">${escapeHtml(upcoming.name)} ${emojiForMeeting(upcoming)}</b>
      <div class="muted" style="font-size:12px;margin:3px 0 6px">${formatTime(upcoming.confirmed.time)} · ${escapeHtml(upcoming.place||'장소 미정')}</div>
      <div class="row" style="gap:6px">${avatarStack(upcoming.members,22,4)}<span class="tiny">${upcoming.members.length}명</span></div></div>
      <span class="dday">${dd===0?'D-DAY':'D-'+dd}</span></button>`;
  }
  return `<div class="screen">${pageHeader({logo:true})}
  ${latest?`<button class="banner" onclick="openNotice('${latest.id}')">${icon('mega',17)}<span style="flex:1">${escapeHtml(latest.text)}</span>${icon('chev',16)}</button>`:''}
  <div class="hero"><div style="flex:1"><h1>오늘도,<br>밋픽과 함께해요!</h1><p>소중한 모임을 더 편리하게,<br>MEETPICK과 함께하세요</p></div>
   <div class="blob"><div class="bigico" style="transform:rotate(-6deg)">${icon('calp',46)}</div></div></div>
  <div class="qa">
   <button class="on" onclick="goTo('#/create')">${icon('plusC',26,'color:var(--mint-d)')}<b>모임 만들기 ${icon('chev',15)}</b><span>새로운 모임을 시작해요</span></button>
   <button onclick="joinPrompt()">${icon('link',26,'color:var(--mint-d)')}<b>초대 코드로 참여하기 ${icon('chev',15)}</b><span>코드를 입력해 모임에 참여해요</span></button>
  </div>
  <div class="card"><div class="sec">${icon('cal',18,'color:var(--mint)')} 다가오는 약속<button class="more" onclick="goTo('#/meetings')">전체보기 ${icon('chev',14)}</button></div>${up}</div>
  <div class="card"><div class="sec">${icon('clock',18,'color:var(--mint)')} 최근 모임<button class="more" onclick="goTo('#/meetings')">전체보기 ${icon('chev',14)}</button></div>
   ${recent.length?recent.map(m=>`<button class="listitem" onclick="goTo('#/meeting/${m.id}')">${meetingThumb(m,48)}<div style="flex:1"><b style="font-size:14px">${escapeHtml(m.name)}</b><div class="tiny" style="margin-top:3px">${m.confirmed?formatDateDot(m.confirmed.date):'일정 조율 중'} · ${m.members.length}명</div></div>${icon('chev',18,'color:var(--sub2)')}</button>`).join(''):`<div class="empty"><div class="muted">아직 모임이 없어요. 첫 모임을 만들어보세요!</div></div>`}
  </div></div>${bottomNav('home')}`;
};
function openNotice(id){ const n = state.notices.find(x=>x.id===id); if(!n) return; n.read = true; save(); goTo(n.link || '#/'); }
function joinPrompt(){
  openModal(`<h3>초대 코드로 참여하기</h3><p class="muted" style="margin-bottom:14px">공유받은 초대 코드를 입력해주세요.</p>
   <input class="inp" id="joinIn" placeholder="예) abc123" autocapitalize="off" autocomplete="off">
   <p class="tiny" style="margin:8px 2px 16px">체험용 초대 코드: <b>abc123</b></p>
   <button class="btn p" onclick="submitJoin()">확인</button>`);
  setTimeout(()=>qs('#joinIn')?.focus(), 50);
}
function submitJoin(){
  const v = (qs('#joinIn').value||'').trim(); if(!v) return showToast('초대 코드를 입력해주세요.');
  const code = v.replace(/\s+/g,'');
  closeModal(); goTo('#/join/'+code);
}

/* 알림 목록 */
screens.notices = () => `<div class="screen nonav">${pageHeader({title:'알림', back:'#/', bell:false, center:true})}
  ${state.notices.length? state.notices.map(n=>`<button class="notice ${n.read?'':'unread'}" onclick="openNotice('${n.id}')"><div class="ic">${icon(n.type==='invite'?'link':n.type==='settle'?'won':n.type==='chat'?'chat':'cal',19)}</div>
   <div style="flex:1"><b style="font-size:14px">${escapeHtml(n.text)}</b><div class="muted" style="font-size:12.5px;margin-top:3px">${escapeHtml(n.sub||'')}</div><div class="tiny" style="margin-top:4px">${timeAgo(n.t)}</div></div></button>`).join('')
   : `<div class="empty"><div class="em">🔔</div>새로운 알림이 없어요</div>`}
  ${state.notices.some(n=>!n.read)?`<button class="btn s" style="margin-top:18px" onclick="state.notices.forEach(n=>n.read=true);save();rerender()">모두 읽음 처리</button>`:''}
</div>`;

