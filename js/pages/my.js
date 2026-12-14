/* my.js — MY 메뉴, 프로필, 알림 설정, 계정 설정 */
/* 20. MY 메인 */
screens.my = () => {
  const mine = myMeetings(); let totalSettle = 0;
  mine.forEach(m=>{ const r = calculateSettlement(m).list.find(x=>x.id==='me'); if(r) totalSettle += r.owed; });
  const item = (ic,t,s,h) => `<button class="menu" onclick="goTo('${h}')"><span class="ic">${icon(ic,21)}</span><div><b>${t}</b><small>${s}</small></div><span class="chev">${icon('chev',18)}</span></button>`;
  return `<div class="screen">${pageHeader({title:`<span class="logo" style="display:inline-flex;align-items:center;gap:6px">${logoMark(24)}<span><b>MEET</b>PICK</span></span>`, gear:true})}
  <div class="card tint"><button class="row" style="width:100%;text-align:left;gap:14px" onclick="goTo('#/profile')">${avatar('me',64,true)}<div style="flex:1"><b style="font-size:18px">${escapeHtml(state.user.name)}님</b><div class="muted" style="font-size:12.5px;margin-top:4px">함께하는 모임이 더 즐거워져요!</div></div>${icon('chev',20,'color:var(--sub)')}</button>
   <div class="hr" style="background:#d5eee5"></div>
   <div class="stat3" style="grid-template-columns:1fr 1fr 1.3fr"><div><div class="tiny">참여한 모임</div><b style="font-size:16px">${mine.length}개</b></div><div><div class="tiny">완료한 모임</div><b style="font-size:16px">${mine.filter(m=>m.status==='done').length}개</b></div><div><div class="tiny">총 정산 금액</div><b style="font-size:16px">${formatWon(totalSettle)}원</b></div></div></div>
  <div class="sec" style="margin:18px 2px 10px">개인 메뉴</div>
  ${item('user','프로필 관리','개인 정보를 수정할 수 있어요','#/profile')}
  ${item('calp','내 모임 기록','참여했던 모임과 활동을 확인해요','#/history')}
  ${item('bell','알림 설정','모임 초대 및 일정 알림을 설정해요','#/notif')}
  ${item('shield','계정 설정','계정 정보 및 로그아웃을 관리해요','#/account')}
  </div>${bottomNav('my')}`;
};

/* 21. 프로필 관리 */
screens.profile = () => { if(uiState.pfFor!=='p'){ uiState.pf = {name:state.user.name, photo:state.user.photo}; uiState.pfFor = 'p'; }
  return `<div class="screen">${pageHeader({title:'프로필 관리', back:'#/my', bell:false, center:true})}
  <div class="center" style="margin:18px 0 22px"><label style="display:inline-block;position:relative;cursor:pointer">
   ${uiState.pf.photo?`<div class="av" style="width:110px;height:110px"><img src="${uiState.pf.photo}"></div>`:`<div class="av" style="width:110px;height:110px;background:${PEOPLE.me.bg};font-size:58px">${PEOPLE.me.emoji}</div>`}
   <span style="position:absolute;right:2px;bottom:4px;width:34px;height:34px;border-radius:50%;background:#fff;box-shadow:var(--shadow);display:grid;place-items:center">${icon('camera',17)}</span>
   <input type="file" accept="image/*" hidden onchange="onPhoto(this)"></label>
   <p class="tiny" style="margin-top:10px">프로필 사진을 변경할 수 있어요 ${uiState.pf.photo?`· <button style="text-decoration:underline;font-size:11.5px;color:var(--sub)" onclick="uiState.pf.photo=null;rerender()">기본 이미지로</button>`:''}</p></div>
  <div class="card"><div class="row"><b style="width:56px;font-size:14px">닉네임</b><div style="flex:1;position:relative"><input class="inp" id="pfName" maxlength="20" value="${escapeHtml(uiState.pf.name)}" oninput="uiState.pf.name=this.value;qs('#pfC').textContent=this.value.length" style="padding-right:54px"><span class="tiny" style="position:absolute;right:12px;top:17px"><span id="pfC">${uiState.pf.name.length}</span> / 20</span></div></div>
   <p class="tiny" style="margin:6px 0 0 66px">사용할 닉네임을 입력해주세요</p></div>
  <div style="height:120px"></div>
  <div class="btns2"><button class="btn o" onclick="uiState.pfFor=null;goTo('#/my')">취소</button><button class="btn p" onclick="saveProfile()">저장</button></div>
  </div>${bottomNav('my')}`;
};
function onPhoto(inp){ const f = inp.files[0]; if(!f) return; const r = new FileReader(); r.onload = () => { const img = new Image(); img.onload = () => {
  const s = Math.min(img.width,img.height), c = document.createElement('canvas'); c.width = c.height = 240;
  c.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,240,240); uiState.pf.photo = c.toDataURL('image/jpeg',.8); rerender(); }; img.src = r.result; }; r.readAsDataURL(f); }
function saveProfile(){ const n = uiState.pf.name.trim(); if(!n) return showToast('닉네임을 입력해주세요.'); state.user.name = n; state.user.photo = uiState.pf.photo; uiState.pfFor = null; save(); showToast('프로필이 저장되었어요!'); goTo('#/my'); }

/* 23. 알림 설정 */
screens.notif = () => { if(uiState.nfFor!=='n'){ uiState.nf = {...state.notif}; uiState.nfFor='n'; }
  const row = (k,ic,t,s) => `<div class="menu" style="cursor:default"><span class="ic">${icon(ic,21)}</span><div><b>${t}</b><small>${s}</small></div><button class="tgl ${uiState.nf[k]?'on':''}" onclick="uiState.nf.${k}=!uiState.nf.${k};rerender()" aria-label="${t}"></button></div>`;
  return `<div class="screen">${pageHeader({title:'알림 설정', back:'#/my', bell:false, center:true})}
  <div class="card tint row" style="gap:14px;padding:18px">${icon('bell',34,'color:var(--mint-d)')}<div><b>모임 알림을 설정해보세요!</b><div class="muted" style="font-size:12.5px;margin-top:3px">중요한 모임 소식을 놓치지 않을 수 있어요</div></div></div>
  ${row('invite','users','초대 알림','새로운 모임 초대 시 알림을 받아요')}
  ${row('schedule','calp','일정 알림','일정 조율 및 최종 확정 시 알림을 받아요')}
  ${row('settle','receipt','정산 알림','지출 등록 및 정산 시 알림을 받아요')}
  <div class="card row" style="gap:10px;background:#f6f9f8;box-shadow:none">${icon('info',18,'color:var(--sub)')}<span class="muted" style="font-size:12.5px">알림을 꺼두어도, 중요한 안내는<br>앱 내 공지로 확인할 수 있어요.</span></div>
  <button class="btn p" style="margin-top:20px" onclick="state.notif={...uiState.nf};uiState.nfFor=null;save();showToast('알림 설정이 저장되었어요.');goTo('#/my')">설정 저장</button>
  </div>${bottomNav('my')}`;
};

/* 24. 계정 설정 */
screens.account = () => {
  const item = (ic,t,s,fn,red) => `<button class="menu ${red?'red':''}" onclick="${fn}"><span class="ic">${icon(ic,21)}</span><div><b>${t}</b><small>${s}</small></div><span class="chev">${icon('chev',18)}</span></button>`;
  return `<div class="screen">${pageHeader({title:'계정 설정', back:'#/my', bell:false, center:true})}
  <div class="card tint row" style="gap:16px;padding:20px">${avatar('me',72,true)}<div><b style="font-size:18px">${escapeHtml(state.user.name)}님</b><div class="muted" style="font-size:13px;margin-top:4px">${escapeHtml(state.user.email)}</div></div></div>
  ${item('user','계정 정보','이메일, 닉네임 등 계정 정보를 확인할 수 있어요','accInfo()')}
  ${item('bank','계좌 관리',state.user.acct?`${escapeHtml(state.user.bank)} ${maskAcct(state.user.acct)}`:'정산용 계좌번호를 등록할 수 있어요 (선택)','goTo(\'#/bank\')')}
  ${item('lock','비밀번호 변경','계정 비밀번호를 변경할 수 있어요','pwChange()')}
  ${item('logout','로그아웃','현재 계정에서 로그아웃합니다','logout()')}
  ${item('trash','회원 탈퇴','서비스 이용을 종료하고 계정을 삭제합니다','withdraw()',true)}
  ${window.CLOUD?'':`<button class="demo" style="margin-top:16px" onclick="resetDemo()">예시 모임 데이터로 되돌리기</button>`}
  </div>${bottomNav('my')}`;
};

/* 계정 정보 보기 */
function accInfo(){ openModal(`<h3>계정 정보</h3><div class="card" style="box-shadow:none;margin:14px 0">
  <div class="inforow"><span class="k">이메일</span>${escapeHtml(state.user.email)}</div><div class="inforow"><span class="k">닉네임</span>${escapeHtml(state.user.name)}</div>
  <div class="inforow"><span class="k">참여 모임</span>${myMeetings().length}개</div></div>
  <div class="btns2"><button class="btn o" onclick="closeModal()">닫기</button><button class="btn s" onclick="closeModal();goTo('#/profile')">프로필 수정</button></div>`); }

/* 비밀번호 변경: 현재 비밀번호를 확인한 뒤 바꿔요 */
function pwChange(){ openModal(`<h3>비밀번호 변경</h3><p class="muted" style="margin-bottom:14px">새 비밀번호는 8자 이상으로 입력해주세요.</p>
  <input class="inp" type="password" id="pw0" placeholder="현재 비밀번호" style="margin-bottom:8px" autocomplete="current-password">
  <input class="inp" type="password" id="pw1" placeholder="새 비밀번호" style="margin-bottom:8px" autocomplete="new-password">
  <input class="inp" type="password" id="pw2" placeholder="새 비밀번호 확인" style="margin-bottom:8px" autocomplete="new-password">
  <div class="errmsg" id="pwErr" style="margin-top:4px"></div>
  <button class="btn p" onclick="doPw()">변경하기</button>`); }
async function doPw(){
  const current = qs('#pw0').value, next = qs('#pw1').value, again = qs('#pw2').value, err = qs('#pwErr');
  if(!current) return err.textContent = '현재 비밀번호를 입력해주세요.';
  if(next.length<8) return err.textContent = '새 비밀번호는 8자 이상이어야 해요.';
  if(next!==again) return err.textContent = '새 비밀번호가 서로 달라요.';
  const result = await changePassword(current, next);
  if(!result.ok) return err.textContent = result.message;
  closeModal(); showToast('비밀번호가 변경되었어요.');
}

/* 로그아웃 */
function logout(){ openModal(`<h3>로그아웃 하시겠어요?</h3><p class="muted" style="margin-bottom:18px">다시 로그인하면 모임 정보를 그대로 볼 수 있어요.</p>
  <div class="btns2"><button class="btn o" onclick="closeModal()">취소</button><button class="btn p" onclick="doLogout()">로그아웃</button></div>`); }
function doLogout(){ closeModal(); logOut(); goTo('#/login'); showToast('로그아웃되었어요.'); }

/* 회원 탈퇴 */
function withdraw(){ openModal(`<h3>정말 탈퇴하시겠어요?</h3><p class="muted" style="margin-bottom:18px;line-height:1.6">이 계정과 이 기기에 저장된 모든 모임·정산 정보가 삭제되며 되돌릴 수 없어요.</p>
  <div class="btns2"><button class="btn o" onclick="closeModal()">취소</button><button class="btn d" onclick="doWithdraw()">탈퇴하기</button></div>`); }
async function doWithdraw(){ closeModal(); const r = await deleteCurrentAccount(); if(r && r.ok===false) return showToast(r.message); goTo('#/login'); showToast('탈퇴가 완료되었어요.'); }

/* 예시 모임 데이터로 되돌리기 (현재 계정의 모임·알림을 예시로 교체) */
function resetDemo(){ openModal(`<h3>예시 모임 데이터로 되돌릴까요?</h3><p class="muted" style="margin-bottom:18px;line-height:1.6">지금 계정의 모임·알림이 모두 지워지고 예시 모임 6개로 바뀌어요.</p>
  <div class="btns2"><button class="btn o" onclick="closeModal()">취소</button><button class="btn p" onclick="doResetDemo()">되돌리기</button></div>`); }
function doResetDemo(){
  const user = state.user, notif = state.notif; state = createSampleData(); state.user = user; state.notif = notif;
  state.meetings.forEach(m=>{ for(const k in m.avail) m.avail[k] = normalizeAvailability(m.avail[k], m.candidates); });
  uiState.calFor = null; save(); closeModal(); showToast('예시 데이터로 되돌렸어요.'); goTo('#/');
}

/* 계좌 입력칸(회원가입·계좌 관리에서 같이 써요) */
const maskAcct = a => { const d = String(a||''); return d.length>4 ? d.slice(0,-4).replace(/\d/g,'•') + d.slice(-4) : d; };
function bankFields(pre, bank, acct){
  return `<div class="row" style="gap:8px"><select class="inp" id="${pre}Bank" style="flex:0 0 42%;min-width:0;padding:0 10px" aria-label="은행"><option value="">은행 선택</option>${BANKS.map(b=>`<option ${b===bank?'selected':''}>${b}</option>`).join('')}</select>
   <input class="inp" id="${pre}Acct" inputmode="numeric" maxlength="24" autocomplete="off" placeholder="계좌번호 (- 포함 가능)" value="${escapeHtml(acct||'')}"></div>`;
}

/* 계좌 관리 */
screens.bank = () => `<div class="screen">${pageHeader({title:'계좌 관리', back:'#/account', bell:false, center:true})}
  <div class="card tint row" style="gap:14px;padding:18px">${icon('bank',32,'color:var(--mint-d)')}<div><b>정산 받을 계좌를 등록해보세요</b><div class="muted" style="font-size:12.5px;margin-top:3px">친구들이 송금할 때 계좌번호를 바로 복사할 수 있어요</div></div></div>
  <div class="card"><div class="field" style="margin-bottom:0"><label>정산 계좌 <span class="opt">(선택)</span></label>
   ${bankFields('bk', state.user.bank||'', state.user.acct||'')}
   <div class="errmsg" id="bkErr" style="margin:8px 2px 0"></div></div></div>
  <div class="card row" style="gap:10px;background:#f6f9f8;box-shadow:none;align-items:flex-start">${icon('shield',20,'color:var(--mint-d);flex:none;margin-top:2px')}
   <div class="muted" style="font-size:12.5px;line-height:1.65"><b style="color:var(--ink)">안전하게 사용돼요</b><br>· 입력한 계좌번호는 <b>정산 송금 안내에만</b> 사용돼요.<br>· 밋픽은 이 정보를 다른 용도로 쓰거나 외부로 가져가지 않아요.<br>· 실제 송금은 항상 각자 직접 해요. 계좌는 비워 두어도 모든 기능을 쓸 수 있어요.</div></div>
  <button class="btn p" onclick="saveBank()">저장</button>
  ${state.user.acct?`<button class="btn o" onclick="removeBank()">등록한 계좌 삭제</button>`:''}
  </div>${bottomNav('my')}`;
function saveBank(){
  const r = validateAccount(qs('#bkBank').value, qs('#bkAcct').value);
  if(!r.ok){ qs('#bkErr').textContent = r.message; return; }
  state.user.bank = r.bank; state.user.acct = r.acct; save(); showToast(r.acct?'계좌가 저장되었어요.':'계좌 정보가 비어 있어요.'); goTo('#/account');
}
function removeBank(){ delete state.user.bank; delete state.user.acct; save(); showToast('등록한 계좌를 삭제했어요.'); goTo('#/account'); }
