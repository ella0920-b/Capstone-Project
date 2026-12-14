/* chat.js — 모임 채팅방(전송·시간 표시·저장)과 AI 대화 정리 실행 */
/* 12~13. 모임 채팅방 + AI 대화 정리 실행 */
/* 메시지 목록 HTML (새 메시지가 오면 이 부분만 다시 그려요) */
function chatMsgsHtml(m){
  let last = '';
  const msgs = m.chat.map(c=>{
    const day = new Date(c.t).toDateString(); let sep = '';
    if(day!==last){ last = day; const d = new Date(c.t); sep = `<div class="dsep"><span>${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일 ${WEEKDAYS[d.getDay()]}요일</span></div>`; }
    if(c.who==='sys') return sep + `<div class="dsep"><span style="background:#fff;border:1px solid var(--line)">${escapeHtml(c.text)}</span></div>`;
    const me = c.who==='me';
    return sep + `<div class="msg ${me?'me':''}">${me?'':avatar(c.who,36)}<div style="${me?'text-align:right':''}">${me?'':`<div class="nm">${escapeHtml(personName(c.who))}</div>`}<div class="row" style="align-items:flex-end;gap:6px;${me?'flex-direction:row-reverse':''}"><div class="bub" style="text-align:left">${escapeHtml(c.text)}</div><span class="tm">${formatClock(c.t)}</span></div></div></div>`;
  }).join('');
  return msgs || '<div class="empty"><div class="em">💬</div>첫 메시지를 남겨보세요!</div>';
}
screens.chat = id => { const m = findMeeting(id); if(!m) return notFound();
  const msgs = chatMsgsHtml(m);
  const ai = uiState.ai && uiState.aiFor===id;
  const st = uiState.aiStep||0;
  return `<div class="screen" style="padding-bottom:calc(${ai?330:200}px + var(--sab))">${pageHeader({title:'모임 채팅방', back:'#/meeting/'+m.id, center:true})}
  <div class="card tint"><div class="mcard">${meetingThumb(m,56)}<div><h3 style="font-size:16px">${escapeHtml(m.name)} ${statusBadge(m)}</h3>
   <div class="meta">${icon('pin',13)} ${escapeHtml(m.place||'장소 미정')}</div><div class="meta">${icon('cal',13)} ${meetingWhenText(m)}</div></div></div>
   <div class="hr"></div><div class="between"><span class="muted" style="font-size:12.5px">${icon('users',14,'vertical-align:-2px')} 참여자 ${m.members.length}명</span>
   <div class="row" style="gap:6px">${m.members.slice(0,5).map(k=>`<div class="center">${avatar(k,30)}<div style="font-size:9.5px;color:var(--sub);margin-top:2px">${escapeHtml(personName(k))}</div></div>`).join('')}</div></div></div>
  <div class="msgs" id="msgs">${msgs}</div>
  </div>
  <div class="chatbar">
   ${ai?`<div class="aipanel"><div class="between"><b style="font-size:14px;color:var(--mint-dd)">${icon('spark',16,'vertical-align:-3px')} 대화 내용을 정리하고 있어요<span class="demotag">데모</span></b><button onclick="cancelAI()">${icon('x',18,'color:var(--sub)')}</button></div>
    <p class="tiny" style="margin-top:4px">채팅 속 키워드를 찾는 규칙 기반 데모예요. 실제 AI 분석이 아니에요.</p>
    <div class="steps">${['채팅 내용 분석','주요 의견 추출','결정 사항 정리'].map((t,i)=>`<div class="step ${i<st?'done':i===st?'cur':''}"><i></i>${t}</div>`).join('')}</div>
    <div class="prog"><div style="width:${Math.min(100,st*33+18)}%"></div></div></div>`
    :`<button class="aibtn" onclick="runAI('${m.id}')" ${m.chat.filter(c=>c.who!=='sys').length?'':'disabled style="opacity:.5"'}>${icon('spark',16)} AI 대화 정리<span class="demotag">데모</span></button>`}
   <div class="chatin"><input id="chatIn" placeholder="메시지를 입력하세요" maxlength="300" onkeydown="if(event.key==='Enter'&&!event.isComposing)sendMsg('${m.id}')"><button class="sendb" onclick="sendMsg('${m.id}')">${icon('send',19)}</button></div>
   <p class="tiny center" style="margin-top:6px">${m.confirmed?`${icon('refresh',12,'vertical-align:-2px')} 일정이 확정되어 모든 참여자에게 공유되었습니다.`:'일정 조율이 진행 중이에요.'}</p>
  </div>${bottomNav('meet')}`;
};
const DEMO_REPLIES = ['좋아요! 👍','확인했어요~','오 그거 좋다!','네네 그렇게 해요 ㅎㅎ','완전 찬성이에요!','알겠어요 🙂','그럼 그날 봬요!'];
function sendMsg(id){
  const inp = qs('#chatIn'); const v = inp.value.trim(); if(!v) return showToast('메시지를 입력해주세요.');
  const m = findMeeting(id); m.chat.push({who:'me', text:v, t:Date.now()}); save();
  inp.value = ''; if(!refreshChatMsgs(id)) rerender(); scrollChat(); qs('#chatIn').focus();
  const others = m.members.filter(k=>k!=='me');
  if(others.length && !window.CLOUD){      /* 데모 자동응답은 체험 모드에서만 (서버 모드에선 실제 참여자 이름으로 가짜 메시지가 올라가요) */ setTimeout(()=>{ const w = others[Math.floor(Math.random()*others.length)];
    m.chat.push({who:w, text:DEMO_REPLIES[Math.floor(Math.random()*DEMO_REPLIES.length)], t:Date.now()}); save();
    if(location.hash==='#/chat/'+id){ const keep = qs('#chatIn')?.value; rerender(); if(qs('#chatIn')){ qs('#chatIn').value = keep||''; } scrollChat(); } }, 1200+Math.random()*900); }
}
/* 채팅 화면에서 메시지 목록만 갱신 (입력 중인 글·포커스·스크롤을 건드리지 않아요) */
function refreshChatMsgs(id){
  const box = qs('#msgs'), m = findMeeting(id); if(!box || !m) return false;
  box.innerHTML = chatMsgsHtml(m);
  const cnt = m.chat.filter(c=>c.who!=='sys').length, ab = qs('.aibtn'); if(ab && cnt) { ab.disabled = false; ab.style.opacity = ''; }
  return true;
}
function scrollChat(){ window.scrollTo({top:document.body.scrollHeight, behavior:'smooth'}); }
function runAI(id){
  uiState.ai = true; uiState.aiFor = id; uiState.aiStep = 0; rerender(); scrollChat();
  clearInterval(uiState.aiT);
  uiState.aiT = setInterval(()=>{ uiState.aiStep++; if(uiState.aiStep>=3){ clearInterval(uiState.aiT); findMeeting(id).summary = makeDemoSummary(findMeeting(id)); save(); setTimeout(()=>{ uiState.ai=false; goTo('#/ai/'+id); }, 450); } if(location.hash==='#/chat/'+id) rerender(); }, 900);
}
function cancelAI(){ clearInterval(uiState.aiT); uiState.ai = false; rerender(); }

