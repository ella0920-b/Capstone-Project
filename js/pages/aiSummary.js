/* aiSummary.js — AI 대화 정리(데모): 규칙 기반 샘플 분석 + 결과 화면 */
/* AI 요약 (규칙 기반 분석) */
const SUPPLY_KEYWORDS = ['돗자리','간식','음료','음식','도시락','과자','치킨','피자','고기','술','맥주','생수','텐트','의자','보드게임','케이크','선물','블루투스 스피커','스피커','카메라','커피','과일','김밥','떡볶이','쓰레기봉투','물티슈','담요'];
const SUPPLY_INTENT = /(챙[겨기길]|준비|가져[가오갈올와]|가지고|들고|싸\s?(?:와|올|갈)|사\s?(?:와|올|갈)|사올|사갈|살게|맡을|담당|필요|빌려)/;
const EAT_INTENT = /(사\s?먹|시켜\s?먹|시켜|먹으러|먹을|먹자|먹고|먹어|먹는|배달|주문|식당|맛집|외식|포장)/;
function makeDemoSummary(m){
  const msgs = m.chat.filter(c=>c.who!=='sys' && c.text);
  const text = msgs.map(c=>c.text).join(' ');
  /* 준비물은 '챙기다/가져가다/준비하다' 같은 말이 같이 나온 메시지에서만 찾아요.
   * '사먹자·시켜먹자·배달·주문·식당'처럼 현지에서 먹는 얘기는 준비물이 아니에요 (예: "치킨 사먹자" → 준비물 아님) */
  const supplyText = msgs.filter(c=>SUPPLY_INTENT.test(c.text) && !EAT_INTENT.test(c.text)).map(c=>c.text).join(' ');
  const mentioned = SUPPLY_KEYWORDS.filter(it=>supplyText.includes(it)).filter((it,_,arr)=>!(it==='스피커' && arr.includes('블루투스 스피커')));
  const assign = {};
  msgs.forEach(c=>{ if(/\?/.test(c.text) || EAT_INTENT.test(c.text)) return; if(!/(챙겨|챙길|준비할|준비해|가져갈|가져올|사갈|살게|사 올|사올|맡을|담당)/.test(c.text)) return;
    mentioned.forEach(it=>{ if(c.text.includes(it) && !assign[it]) assign[it] = c.who; }); });
  let places = [...new Set((text.match(/[가-힣A-Za-z0-9]+(?:공원|역|입구|출구|카페|식당|해수욕장|국립공원|광장|터미널)/g)||[]))];
  places = places.filter(p=>!(m.place||'').includes(p) && !places.some(q=>q!==p && q.includes(p))).slice(0,3);
  const times = [...new Set((text.match(/\d{1,2}월\s?\d{1,2}일|\d{1,2}일\([월화수목금토일]\)|\d{1,2}시(?:\s?\d{1,2}분)?/g)||[]))].slice(0,3);
  const place = m.place || places[0];
  const sched = m.confirmed ? `${parseDate(m.confirmed.date).getFullYear()}년 ${formatDateKo(m.confirmed.date)} ${formatTime(m.confirmed.time)}` : (times.length ? times.join(', ') + ' 언급 (미확정)' : '일정 조율 진행 중');
  const unassigned = mentioned.filter(it=>!assign[it]);
  const summary = `${place?place+'에서 ':''}${m.name} 모임을 진행하기로 하고, ${m.confirmed?'모임 일정과 장소를 확정했으며':'일정은 투표로 조율하기로 했으며'}${mentioned.length?` ${mentioned.slice(0,4).join(', ')} 등 준비물에 대해 논의했어요.`:' 모임 세부 사항에 대해 이야기를 나눴어요.'}`;
  const opinions = [`<b>일정:</b> ${escapeHtml(sched)}`];
  if(place || places.length) opinions.push(`<b>장소:</b> ${escapeHtml([...new Set([m.place, ...places].filter(Boolean))].join(', '))}`);
  if(mentioned.length) opinions.push(`<b>준비물:</b> ${escapeHtml(mentioned.join(', '))}`);
  opinions.push(`<b>대화 참여:</b> ${new Set(msgs.map(c=>c.who)).size}명 · 메시지 ${msgs.length}개`);
  const decided = [];
  if(m.confirmed) decided.push(`<b>모임 일정:</b> ${escapeHtml(sched)}`);
  if(m.place) decided.push(`<b>장소:</b> ${escapeHtml(m.place)}`);
  decided.push(`<b>참여 인원:</b> ${m.members.length}명`);
  Object.entries(assign).forEach(([it,w])=>decided.push(`<b>${escapeHtml(it)}:</b> ${escapeHtml(personName(w))} 담당`));
  const pending = [];
  if(!m.confirmed) pending.push('최종 모임 날짜가 아직 확정되지 않았어요. 가능 날짜 제출을 완료해주세요.');
  if(unassigned.length) pending.push(`준비물(${unassigned.join(', ')})을 누가 챙길지 아직 정해지지 않았어요.`);
  if(mentioned.length && !m.expenses.length) pending.push('준비물 구매 비용 분담에 대해 추가 논의가 필요해요.');
  const unanswered = msgs.filter((c,i)=>/\?$/.test(c.text.trim()) && i===msgs.length-1);
  unanswered.forEach(c=>pending.push(`"${c.text.slice(0,40)}" 질문에 대한 답변이 필요해요.`));
  // 할 일(To-do): 채팅에서 맡기로 한 일 + 아직 남은 일
  const todos = [];
  Object.entries(assign).forEach(([it,w])=>todos.push(`<b>${escapeHtml(personName(w))}:</b> ${escapeHtml(it)} 챙기기`));
  unassigned.forEach(it=>todos.push(`<b>모두:</b> ${escapeHtml(it)} 챙길 사람 정하기`));
  const notSubmitted = m.members.filter(k=>!m.avail[k]);
  if(!m.confirmed && m.candidates.length && notSubmitted.length) todos.push(`<b>${escapeHtml(notSubmitted.map(personName).join(', '))}:</b> 가능한 시간 제출하기`);
  if(!m.confirmed && !m.candidates.length) todos.push('<b>방장:</b> 일정 후보 날짜 등록하기');
  return {summary, opinions, decided, pending, todos, at:Date.now(), demo:true};
}

/* 14. AI 정리 결과 — 주요 의견 / 확정 사항 / 미결 사항 / 할 일 (4개 항목) */
/* ※ 지금은 "데모"예요. 서버·AI API 없이 채팅 글자를 규칙으로 훑어 만든 샘플 결과이고,
 *   실제 AI가 분석한 결과가 아니에요. 나중에 진짜 AI를 붙이려면 makeDemoSummary(m) 자리를
 *   서버 API 호출로 바꾸면 돼요. (API 키는 브라우저 코드에 넣으면 안 돼요) */
screens.ai = id => { const m = findMeeting(id); if(!m) return notFound();
  const s = (m.summary && m.summary.todos) ? m.summary : (m.summary = makeDemoSummary(m));
  const block = (ic, title, items, warn) => `<div class="card ai ${warn?'warn':''}"><h4><span class="ico">${icon(ic,17)}</span>${title}</h4><ul>${items.map(x=>`<li>${x}</li>`).join('')}</ul></div>`;
  return `<div class="screen">${pageHeader({title:'AI 정리 결과', back:'#/chat/'+m.id, center:true})}
  <div class="demonote"><b>⚠️ 데모 결과예요.</b> 실제 AI가 분석한 내용이 아니에요. 채팅 속 키워드와 문장 패턴으로 만든 샘플이라 틀릴 수 있어요. (AI 연동은 아직 구현되지 않았어요)</div>
  <div class="card tint"><div class="row" style="gap:14px"><div class="bigico" style="width:54px;height:54px;border-radius:16px">${icon('bot',30)}</div>
   <div><b style="font-size:14.5px;line-height:1.45">${escapeHtml(m.name)}<br>대화 정리 <span class="demotag">데모</span></b></div></div>
   <div class="hr" style="background:#d5eee5"></div><p style="font-size:13px;line-height:1.6">${escapeHtml(s.summary)}</p></div>
  ${block('chat','주요 의견', s.opinions)}
  ${block('checkC','확정 사항', s.decided)}
  ${block('clock','미결 사항', s.pending.length?s.pending.map(escapeHtml):['모든 사항이 정리되었어요! 🎉'], true)}
  ${block('list','할 일', s.todos.length?s.todos:['지금 남은 할 일이 없어요 🎉'])}
  <p class="tiny center" style="margin:-2px 0 12px">${new Date(s.at).toLocaleString('ko-KR')} 기준 · 데모(규칙 기반) 분석</p>
  <button class="btn p" onclick="goTo('#/chat/${m.id}')">${icon('arrowL',18)} 채팅방 돌아가기</button>
  </div>${bottomNav('meet')}`;
};
