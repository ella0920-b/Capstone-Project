/* meeting.js — 모임 만들기·초대·참여·상세·삭제, 내 모임 목록/기록 */
/* 2. 모임 생성 */
screens.create = () => `<div class="screen nonav create">${pageHeader({title:'모임 만들기', back:'#/', bell:false, center:true})}
  <div class="center" style="margin:4px 0 12px"><label class="photopick" id="cPhoto" aria-label="모임 사진 등록">${photoPickInner(uiState.cPhoto)}<input type="file" accept="image/*" hidden onchange="pickMeetingPhoto(this,'c')"></label>
  <div class="ttl">새로운 모임을 만들어보세요!</div><p class="desc">함께할 모임의 정보를 입력해주세요</p></div>
  <div class="field"><label>모임명 <span class="req">*</span></label><input class="inp" id="cName" maxlength="30" placeholder="모임 이름을 입력해주세요" oninput="qs('#cN1').textContent=this.value.length"><div class="cnt"><span id="cN1">0</span> / 30</div></div>
  <div class="field"><label>모임 설명 <span class="opt">(선택)</span></label><textarea class="inp" id="cDesc" maxlength="200" placeholder="모임에 대해 간단히 소개해주세요" oninput="qs('#cN2').textContent=this.value.length"></textarea><div class="cnt"><span id="cN2">0</span> / 200</div></div>
  <div class="field"><label>모임 장소 <span class="opt">(선택)</span></label><input class="inp" id="cPlace" maxlength="40" placeholder="예) 여의도 한강공원"></div>
  <div class="field"><label>일정 등록 기간 <span class="req">*</span></label>
   <p class="tiny" style="margin:-2px 0 8px">참여자들이 가능한 날짜를 입력할 수 있는 기간이에요</p>
   <div class="presets"><button type="button" class="chip" onclick="setPeriod(7)">일주일</button><button type="button" class="chip" onclick="setPeriod(30)">한 달</button><button type="button" class="chip" onclick="setPeriod(60)">두 달</button></div>
   <div class="row" style="gap:8px"><input class="inp" type="date" id="cS" min="${todayString()}" value="${todayString()}"><span class="muted">~</span><input class="inp" type="date" id="cE" min="${todayString()}"></div></div>
  <div class="field dlf"><label>일정 입력 마감시간 <span class="opt">(선택)</span><span class="dlcus" id="dlCus" style="${['nm','nh','nd'].includes(uiState.dl)?'display:inline-flex':''}"><input class="inp" id="dlN" type="number" inputmode="numeric" min="1" value="${uiState.dlN||12}" oninput="uiState.dlN=this.value"><b id="dlU">${uiState.dl==='nd'?'일':uiState.dl==='nm'?'분':'시간'}</b> 후</span></label>
   <div class="dlchips" id="dlChips">${[['nm','N분'],['1h','1시간'],['3h','3시간'],['6h','6시간'],['nh','N시간'],['1d','1일'],['nd','N일'],['none','등록 안 함']].map(([k,t])=>`<button type="button" class="chip${(uiState.dl||'none')===k?' on':''}" data-k="${k}" onclick="setDeadline('${k}')">${t}</button>`).join('')}</div></div>
  <button class="btn p" onclick="createMeeting()">모임 생성하기</button>
  <button class="btn o" onclick="uiState.cPhoto=null;uiState.dl='none';goTo('#/')">취소</button>
</div>`;
/* 모임 사진: 작게 줄여서(긴 변 640px, JPEG) 데이터 주소로 저장해요 — 별도 파일 저장소 없이 무료로 동작 */
function resizeImage(file, max=640, q=.75){
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { const k = Math.min(1, max/Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width*k); c.height = Math.round(img.height*k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', q)); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('image')); };
    img.src = url;
  });
}
const photoPickInner = p => p ? `<img src="${p}" alt=""><span class="pchg">${icon('camera',13)} 변경</span>` : `${icon('camera',24,'color:var(--mint-d)')}<span>모임 사진<br><small>(선택)</small></span>`;
function clearEditPhoto(){ uiState.ePhoto = ''; const b = qs('#ePhotoBox'); if(b) b.innerHTML = photoPickInner('') + '<input type="file" accept="image/*" hidden onchange="pickMeetingPhoto(this,\'e\')">'; }
async function pickMeetingPhoto(inp, kind){
  const f = inp.files && inp.files[0]; if(!f) return;
  try{ const p = await resizeImage(f); uiState[kind==='c'?'cPhoto':'ePhoto'] = p;
    const box = qs(kind==='c'?'#cPhoto':'#ePhotoBox'); if(box){ box.innerHTML = photoPickInner(p) + '<input type="file" accept="image/*" hidden onchange="pickMeetingPhoto(this,\''+kind+'\')">'; }
  }catch(e){ showToast('사진을 불러오지 못했어요. 다른 사진을 선택해주세요.'); }
  inp.value = '';
}
/* 일정 입력 마감시간: 모임을 만든 시각부터 계산해요 (N시간·N일은 숫자를 직접 입력) */
function setDeadline(k){
  uiState.dl = k;
  document.querySelectorAll('#dlChips .chip').forEach(b=>b.classList.toggle('on', b.dataset.k===k));
  const cus = qs('#dlCus'), custom = k==='nm' || k==='nh' || k==='nd';
  cus.style.display = custom ? 'inline-flex' : 'none';
  if(custom){ qs('#dlU').textContent = k==='nm' ? '분' : k==='nh' ? '시간' : '일'; const i = qs('#dlN'); i.max = k==='nm' ? 720 : k==='nh' ? 720 : 30; i.focus(); i.select(); }
}
function readDeadline(){      // → {ok, ms} / {ok:false, msg}
  const k = uiState.dl || 'none', fixed = {'1h':1,'3h':3,'6h':6,'1d':24};
  if(k==='none') return {ok:true, ms:null};
  let hours = fixed[k];
  if(k==='nm' || k==='nh' || k==='nd'){
    const n = Number(qs('#dlN').value), max = k==='nd' ? 30 : 720, unit = k==='nm' ? '분' : k==='nh' ? '시간' : '일';
    if(!Number.isInteger(n) || n<1 || n>max) return {ok:false, msg:`마감시간은 1~${max}${unit} 사이의 숫자로 입력해주세요.`};
    hours = k==='nm' ? n/60 : k==='nh' ? n : n*24;
  }
  return {ok:true, ms:Date.now()+hours*3600e3};
}
/* 마감 안내 문구 */
function deadlineLeft(m){
  if(!m.deadline) return null; const d = m.deadline-Date.now(); if(d<=0) return '마감됨';
  const mi = Math.ceil(d/60000), days = Math.floor(mi/1440), h = Math.floor((mi%1440)/60), mm = mi%60;
  return days ? `마감 ${days}일${h?` ${h}시간`:''} 남음` : h ? `마감 ${h}시간${mm?` ${mm}분`:''} 남음` : `마감 ${mm}분 남음`;
}
const isClosed = m => !!m.deadline && Date.now()>=m.deadline;
function setPeriod(days){
  const s = new Date(); const e = new Date(); e.setDate(e.getDate()+days);
  qs('#cS').value = formatYmd(s); qs('#cE').value = formatYmd(e);
}
function createMeeting(){
  const name = qs('#cName').value.trim(), desc = qs('#cDesc').value.trim(), place = qs('#cPlace').value.trim(), s = qs('#cS').value, e = qs('#cE').value;
  if(!name) return showToast('모임 이름을 입력해주세요.');
  if(!s || !e) return showToast('일정 등록 기간을 선택해주세요.');
  if(e < s) return showToast('종료일은 시작일 이후여야 해요.');
  const dl = readDeadline(); if(!dl.ok) return showToast(dl.msg);
  const m = {id:'m'+makeId(), code:makeId(), name, desc, place, ...(uiState.cPhoto?{photo:uiState.cPhoto}:{}), ...(dl.ms?{deadline:dl.ms}:{}), periodStart:s, periodEnd:e, owner:'me', members:['me'], candidates:[], defaultTime:'14:00', avail:{}, confirmed:null, status:'active', expenses:[], settled:false, createdAt:Date.now(), chat:[]};
  uiState.cPhoto = null; uiState.dl = 'none'; state.meetings.push(m); save(); showToast('모임이 만들어졌어요!'); goTo('#/created/'+m.id);
}

/* 3. 모임 생성 완료 */
screens.created = id => { const m = findMeeting(id); if(!m) return notFound();
  return `<div class="screen nonav created">
  <div class="center" style="margin:0 0 26px"><div class="blob"><div class="okcircle">${icon('check',40,'stroke-width:3')}</div></div>
  <div class="ttl">모임 생성이 완료되었어요!</div><p class="desc">이제 친구들을 초대하고,<br>함께할 일정을 정해보세요!</p></div>
  ${meetingInfoCard(m)}<div style="height:10px"></div>
  <button class="btn p" onclick="goTo('#/invite/${m.id}')">${icon('share',18)} 참여자 초대하기</button>
  <button class="btn o" onclick="goTo('#/meeting/${m.id}')">${icon('enter',18)} 모임방 입장하기</button></div>`;
};

/* 4. 참여자 초대 */
const inviteUrl = m => `${location.href.split('#')[0]}#/join/${m.code}`;
screens.invite = id => { const m = findMeeting(id); if(!m) return notFound();
  const others = Object.keys(PEOPLE).filter(k=>k!=='me' && !m.members.includes(k));
  return `<div class="screen nonav invite">${pageHeader({title:'참여자 초대', back:'#/meeting/'+m.id, bell:false, center:true})}
  <div class="invc">
  <div class="center" style="margin:10px 0 22px"><div class="blob"><div class="bigico">${icon('link',42)}</div></div>
  <div class="ttl">모임에 참여할 사람을 초대해보세요!</div><p class="desc">초대 링크나 코드를 공유하여<br>친구들을 모임에 초대할 수 있어요</p></div>
  ${meetingInfoCard(m)}
  <div class="field" style="margin-top:16px"><label>초대 링크</label>
   <div class="row" style="background:#fff;border:1.5px solid var(--line);border-radius:14px;padding:6px 6px 6px 14px">
    <div style="flex:1;font-size:12.5px;color:var(--sub);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(inviteUrl(m))}</div>
    <button class="chip" onclick="copyInvite('${m.id}')">${icon('copy',14)} 링크 복사</button></div></div>
  <div class="field"><label>초대 코드</label>
   <div class="row" style="background:#fff;border:1.5px solid var(--line);border-radius:14px;padding:6px 6px 6px 14px">
    <div style="flex:1"><b style="font-size:17px;letter-spacing:2px">${m.code}</b></div>
    <button class="chip" onclick="copyCode('${m.id}')">${icon('copy',14)} 코드 복사</button></div></div>
  <div style="height:14px"></div>
  <button class="btn p" onclick="goTo('#/meeting/${m.id}')">초대 완료하고 모임방으로 이동</button>
  ${!window.CLOUD && others.length && m.members.length<4?`<button class="demo" onclick="demoFriends('${m.id}')">시연용: 가상 친구 ${Math.min(3,others.length)}명이 코드로 참여한 것처럼 추가하기</button>`:''}
  </div></div>`;
};
const inviteMsg = m => `[${m.name}] 초대장이 도착했어요!\n${inviteUrl(m)}`;
async function copyInvite(id){ const ok = await copyText(inviteMsg(findMeeting(id))); showToast(ok?'초대 링크가 복사되었어요! 그대로 붙여넣어 보내세요':'복사에 실패했어요.'); }
async function copyCode(id){ const ok = await copyText(findMeeting(id).code); showToast(ok?'초대 코드가 복사되었어요!':'복사에 실패했어요.'); }
function demoFriends(id){
  const m = findMeeting(id); const add = Object.keys(PEOPLE).filter(k=>k!=='me' && !m.members.includes(k)).slice(0,3);
  add.forEach(k=>m.members.push(k)); addNotice('invite', `「${m.name}」에 ${add.length}명이 참여했어요`, add.map(personName).join(', '), '#/meeting/'+m.id);
  save(); showToast(`${add.map(personName).join(', ')}님이 참여했어요!`); rerender();
}

/* 5. 초대 코드 접속 */
screens.join = code => {
  const m = state.meetings.find(x=>x.code===code);
  if(!m) return `<div class="screen nonav">${pageHeader({title:'초대 코드 접속', back:'#/', bell:false, center:true})}
    <div class="empty" style="margin-top:40px"><div class="em">🔍</div><b>초대 정보를 찾을 수 없어요</b>
    <p class="desc">코드가 올바른지 확인해주세요.<br>이 시연 버전은 데이터를 브라우저에 저장하므로,<br>같은 기기·브라우저에서 만든 모임만 참여할 수 있어요.</p></div>
    <button class="btn s" onclick="goTo('#/')">홈으로</button></div>`;
  const joined = isMember(m);
  return `<div class="screen nonav">${pageHeader({title:'초대 코드 접속', back:'#/', bell:false, center:true})}
  <div class="center" style="margin:10px 0 22px"><div class="blob">${photoBox(m.photo,88,`<div class="bigico">${icon('users',44)}</div>`)}</div>
  <div class="ttl">[${escapeHtml(m.name)}]<br>초대장이 도착했어요!</div><p class="desc">${joined?'이미 참여 중인 모임이에요.':'아래 정보를 확인하고,<br>참여 여부를 선택해주세요.'}</p></div>
  <div class="card"><div class="mcard">${photoBox(m.photo,58,`<div class="bigico" style="width:58px;height:58px;border-radius:16px;background:var(--mint-ll);box-shadow:none">${icon('calp',30)}</div>`)}
   <div><h3 style="font-size:16px">${escapeHtml(m.name)}</h3><div class="muted" style="font-size:12.5px;margin-top:3px">${escapeHtml(m.desc||'')}</div></div></div>
   <div class="hr"></div>
   <div class="meta" style="font-size:13px">${icon('pin',15)} ${escapeHtml(m.place||'장소 미정')}</div>
   <div class="meta" style="font-size:13px">${icon('cal',15)} ${m.confirmed?`${formatDateDot(m.confirmed.date)} ${formatTime(m.confirmed.time)}`:`일정 등록 기간 ${formatDateShort(m.periodStart)} ~ ${formatDateShort(m.periodEnd)}`}</div>
   <div class="meta" style="font-size:13px">${icon('users',15)} ${m.members.length}명 (${m.members.map(personName).map(escapeHtml).join(' ')})</div></div>
  <div style="height:8px"></div>
  ${joined?`<button class="btn p" onclick="goTo('#/meeting/${m.id}')">모임방 입장하기</button>`:
   `<button class="btn p" onclick="joinMeeting('${m.id}')">참여하기</button><button class="btn o" onclick="goTo('#/')">참여 취소</button>`}
  </div>`;
};
function joinMeeting(id){
  const m = findMeeting(id); if(!m.members.includes('me')) m.members.push('me');
  state.notices.forEach(n=>{ if(n.link==='#/join/'+m.code) n.read = true; });
  m.chat.push({who:'sys', text:`${state.user.name}님이 모임에 참여했어요.`, t:Date.now()});
  save(); showToast('모임에 참여했어요!'); goTo('#/joined/'+m.id);
}

/* 6. 모임 참여 완료 */
screens.joined = id => { const m = findMeeting(id); if(!m) return notFound();
  return `<div class="screen nonav">${pageHeader({title:'모임 참여 완료', bell:false, center:true})}
  <div class="center" style="margin:16px 0 24px"><div class="blob"><div class="okcircle">${icon('check',40,'stroke-width:3')}</div></div>
  <div class="ttl">모임 참여가 완료되었어요!</div><p class="desc">이제 ${escapeHtml(m.name)} 모임의<br>멤버가 되셨어요.</p></div>
  <div class="card"><div class="mcard">${photoBox(m.photo,58,`<div class="bigico" style="width:58px;height:58px;border-radius:16px;background:var(--mint-ll);box-shadow:none">${icon('calp',30)}</div>`)}
   <div><h3 style="font-size:16px">${escapeHtml(m.name)}</h3><div class="muted" style="font-size:12.5px;margin-top:3px">${escapeHtml(m.desc||'')}</div></div></div>
   <div class="hr"></div>
   <div class="meta">${icon('pin',15)} ${escapeHtml(m.place||'장소 미정')}</div><div class="meta">${icon('cal',15)} ${meetingWhenText(m)}</div><div class="meta">${icon('users',15)} ${m.members.length}명</div></div>
  <div class="sec" style="margin-top:18px;font-size:13.5px"><span class="bar"></span>참여자 목록</div>
  <div class="row" style="justify-content:center;gap:12px;margin-bottom:24px">${m.members.map(i=>`<div class="center">${avatar(i,50)}<div class="tiny" style="margin-top:4px">${escapeHtml(personName(i))}</div></div>`).join('')}</div>
  <button class="btn p" onclick="goTo('#/meeting/${m.id}')">모임방 입장하기</button></div>`;
};

/* 7. 모임 상세 홈 */
screens.meeting = id => { const m = findMeeting(id); if(!m) return notFound();
  if(!isMember(m)) return screens.join(m.code);
  const sub = m.members.filter(k=>m.avail[k]).length, tot = m.members.length, pct = tot?Math.round(sub/tot*100):0;
  const C = 2*Math.PI*36;
  const canManage = m.owner==='me';
  const total = m.expenses.reduce((a,e)=>a+e.amount,0);
  return `<div class="screen room">${pageHeader({title:'모임방', back:'#/meetings', center:true})}
  ${meetingHeader(m,'',canManage?`<div class="mact"><button onclick="askEdit('${m.id}')" aria-label="모임 편집">${icon('edit',19)}</button><button class="del" onclick="askDelete('${m.id}')" aria-label="모임 삭제">${icon('trash',19)}</button></div>`:`<div class="mact"><button class="del" onclick="askLeave('${m.id}')" aria-label="모임 나가기">${icon('logout',19)}</button></div>`)}
  <div class="card"><div class="sec" style="flex-wrap:wrap">${icon('cal',18,'color:var(--mint)')} 실시간 참여 현황 & 일정 등록 현황
   <span class="chip" style="margin-left:auto;height:26px;font-size:11.5px">${m.confirmed?'일정 확정 완료':m.deadline?`<span style="${isClosed(m)?'color:#d4574d':''}">${deadlineLeft(m)}</span>`:`등록 기간 ~${formatDateShort(m.periodEnd)}`}</span></div>
   <div class="row" style="gap:16px"><div class="ring"><svg width="88" height="88" viewBox="0 0 88 88"><circle cx="44" cy="44" r="36" stroke="#e5f3ee" stroke-width="9" fill="none"/>
    <circle cx="44" cy="44" r="36" stroke="var(--mint)" stroke-width="9" fill="none" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-pct/100)}" transform="rotate(-90 44 44)"/></svg><b>${pct}%</b></div>
    <div><b style="font-size:20px">${sub}명 / ${tot}명</b><div class="muted" style="font-size:12.5px;margin-top:3px">일정 등록했어요!</div>
    <div class="tiny" style="margin-top:8px">${m.confirmed?`확정: ${formatDateKo(m.confirmed.date)} ${formatTime(m.confirmed.time)}`:m.candidates.length?`현재 ${tot}명 중 ${sub}명이 가능 날짜를 제출했어요`:'아직 일정 후보가 등록되지 않았어요'}</div></div></div>
   <div class="hr"></div>
   <div class="members">${m.members.map(k=>`<div><div class="mwrap">${avatar(k,48)}</div>
    <div class="nm ${k===m.owner?'own':''}">${escapeHtml(personName(k))}</div>
    <div class="tiny">${m.avail[k]?'✓ 등록':'미등록'}</div></div>`).join('')}</div>
  </div>
  <div class="card"><div class="sec"><span class="bar"></span>모임 정보</div>
   <div class="inforow"><span class="k">${icon('cal',15)} 날짜</span>${m.confirmed?`${formatDateDot(m.confirmed.date)} ${formatTime(m.confirmed.time)}`:'조율 중'}</div>
   <div class="inforow"><span class="k">${icon('pin',15)} 장소</span>${escapeHtml(m.place||'미정')}</div>
   <div class="inforow"><span class="k">${icon('file',15)} 소개</span>${escapeHtml(m.desc||'-')}</div>
   ${total?`<div class="inforow"><span class="k">${icon('won',15)} 지출</span>${formatWon(total)}원</div>`:''}
  </div>
  <div class="btns2"><button class="btn o" onclick="goTo(scheduleRoute('${m.id}'))">${icon('cal',18,'color:var(--mint)')} 내 일정 등록하기 ${icon('chev',15)}</button>
   <button class="btn o" onclick="goTo('#/settle/${m.id}')">${icon('won',18,'color:var(--mint)')} 정산 관리 ${icon('chev',15)}</button></div>
  <div class="btns2" style="margin-top:8px"><button class="btn s" onclick="goTo('#/chat/${m.id}')">${icon('chat',18)} 모임 채팅방</button>
   <button class="btn s" onclick="goTo('#/invite/${m.id}')">${icon('share',18)} 초대하기</button></div>
  ${m.status==='active'&&m.confirmed&&m.owner==='me'?`<button class="demo" onclick="finishMeeting('${m.id}')">모임을 '완료' 상태로 변경하기</button>`:''}
  </div>${bottomNav('meet')}`;
};
function scheduleRoute(id){ const m = findMeeting(id);
  if(m.confirmed) return '#/confirmed/'+id;
  if(!m.candidates.length) return '#/candidates/'+id;
  if(!m.avail.me) return '#/avail/'+id;
  return '#/common/'+id;
}
function askEdit(id){ const m = findMeeting(id); if(!m) return; uiState.ePhoto = undefined;
  openModal(`<h3>모임 정보 편집</h3>
  <div class="ehead"><label class="photopick sm" id="ePhotoBox">${photoPickInner(uiState.ePhoto===undefined?m.photo:uiState.ePhoto)}<input type="file" accept="image/*" hidden onchange="pickMeetingPhoto(this,'e')"></label>
   <div class="ehinfo"><b>모임 사진</b><span>모임방과 초대 화면에 표시돼요</span><button class="linkbtn" type="button" onclick="clearEditPhoto()">사진 삭제</button></div></div>
  <div class="field"><label>모임명</label><input class="inp" id="eName" maxlength="30" value="${escapeHtml(m.name)}"></div>
  <div class="field"><label>모임 장소</label><input class="inp" id="ePlace" maxlength="40" value="${escapeHtml(m.place||'')}"></div>
  <div class="field"><label>모임 설명</label><textarea class="inp" id="eDesc" maxlength="200">${escapeHtml(m.desc||'')}</textarea></div>
  <div class="btns2"><button class="btn o" onclick="closeModal()">취소</button><button class="btn p" onclick="doEdit('${id}')">저장</button></div>`); }
function doEdit(id){ const m = findMeeting(id); const name = qs('#eName').value.trim();
  if(!name) return showToast('모임 이름을 입력해주세요.');
  if(uiState.ePhoto!==undefined){ if(uiState.ePhoto) m.photo = uiState.ePhoto; else delete m.photo; uiState.ePhoto = undefined; }
  m.name = name; m.place = qs('#ePlace').value.trim(); m.desc = qs('#eDesc').value.trim();
  save(); closeModal(); showToast('모임 정보를 수정했어요.'); rerender(); }
function askDelete(id){ const m = findMeeting(id); if(!m) return;
  openModal(`<h3>「${escapeHtml(m.name)}」 모임을 삭제할까요?</h3><p class="muted" style="margin-bottom:18px;line-height:1.6">일정, 채팅, 정산 기록이 모두 사라지고 되돌릴 수 없어요.${m.members.length>1?`<br>참여 중인 ${m.members.length-1}명에게서도 이 모임이 삭제돼요.`:''}</p>
  <div class="btns2"><button class="btn o" onclick="closeModal()">취소</button><button class="btn d" onclick="doDelete('${id}')">삭제하기</button></div>`); }
function doDelete(id){ closeModal(); state.meetings = state.meetings.filter(m=>m.id!==id); save(); showToast('모임이 삭제되었어요.'); goTo('#/meetings'); }
/* 방장이 아닌 참여자가 모임에서 나가기: 내 가능 시간·지출 부담·송금 체크가 모두 빠지고, 남은 사람들끼리 다시 계산돼요 */
function askLeave(id){ const m = findMeeting(id); if(!m) return;
  openModal(`<h3>「${escapeHtml(m.name)}」 모임에서 나갈까요?</h3><p class="muted" style="margin-bottom:18px;line-height:1.6">내가 입력한 가능 시간과 정산 내역에서 빠져요.<br>내가 결제한 지출은 정산에서 제외되고, 나머지 참여자끼리 다시 계산돼요.</p>
  <div class="btns2"><button class="btn o" onclick="closeModal()">취소</button><button class="btn d" onclick="doLeave('${id}')">나가기</button></div>`); }
function doLeave(id){ closeModal(); state.meetings = state.meetings.filter(m=>m.id!==id); save(); showToast('모임에서 나갔어요.'); goTo('#/meetings'); }
function finishMeeting(id){ const m = findMeeting(id); m.status = 'done'; save(); showToast('모임이 완료 처리되었어요.'); rerender(); }


/* 내 모임 목록 (탭) & 22. 내 모임 기록 */
function listScreen(isHistory){
  const tab = uiState.tab || 'all';
  const ms = myMeetings().filter(m=>tab==='all'||(tab==='active'?m.status==='active':m.status==='done'))
    .sort((a,b)=>(a.status===b.status?0:a.status==='active'?-1:1) || ((b.confirmed?.date||'9999').localeCompare(a.confirmed?.date||'9999')) || b.createdAt-a.createdAt);
  return `<div class="screen">${pageHeader({title: isHistory?'내 모임 기록':'내 모임', back: isHistory?'#/my':null, center:isHistory})}
  ${isHistory?'':`<p class="muted" style="margin:-4px 2px 14px;font-size:13px">참여 중인 모임 ${myMeetings().filter(m=>m.status==='active').length}개 · 전체 ${myMeetings().length}개</p>`}
  <div class="tabs">${[['all','전체 모임'],['active','진행 중인 모임'],['done','지난 모임']].map(([k,l])=>`<button class="${tab===k?'on':''}" onclick="uiState.tab='${k}';rerender()">${l}</button>`).join('')}</div>
  ${ms.map(m=>`<div class="card" style="display:flex;gap:10px;align-items:center;width:100%;padding-right:10px"><button style="display:flex;gap:13px;align-items:center;flex:1;min-width:0;text-align:left" onclick="goTo('#/meeting/${m.id}')">${meetingThumb(m,58)}
   <div style="flex:1;min-width:0"><div class="between"><b style="font-size:14.5px">${escapeHtml(m.name)}</b>${statusBadge(m)}</div>
   <div class="meta">${icon('users',13)} ${m.members.length}명 · ${m.confirmed?formatDateDot(m.confirmed.date):'일정 조율 중'}</div>
   <div class="row" style="margin-top:6px">${avatarStack(m.members,24,3)}</div></div>${icon('chev',18,'color:var(--sub2)')}</button></div>`).join('')}
  <div class="empty">${icon('cal',26,'color:var(--sub2)')}<div style="margin-top:6px;font-size:13px">${ms.length?'더 이상 모임이 없어요':'해당하는 모임이 없어요'}</div></div>
  ${isHistory?'':`<button class="btn p" onclick="goTo('#/create')">${icon('plus',18)} 새 모임 만들기</button>`}
  </div>${bottomNav(isHistory?'my':'meet')}`;
}
screens.meetings = () => listScreen(false);
screens.history = () => listScreen(true);

