/* =========================================================
 * cloud.js — Firebase(로그인 + Firestore) 연동. 서버 저장 모드
 *
 *  firebase-config.js 에 설정값이 있을 때만 켜져요(CLOUD=true).
 *  비어 있으면 아무것도 하지 않아서 기존처럼 이 브라우저(LocalStorage)에서만 동작해요.
 *
 *  저장 구조 (Firestore)
 *    users/{uid}       내 프로필·알림 설정·알림 목록·(선택)정산 계좌. 본인만 읽고 써요.
 *    meetings/{id}     모임 전체. memberIds 에 든 사람만 읽고 써요. (참여자 이름·계좌는 memberInfo 에)
 *    invites/{code}    초대 코드 → 모임 id 와 "미리보기 정보". 코드를 아는 로그인 사용자만 한 건씩 읽어요.
 *
 *  앱 안에서는 지금처럼 내 id 를 'me' 로 쓰고, 서버에 넣고 뺄 때만 uid 로 바꿔요(toRemote / toLocal).
 *  화면 코드는 그대로 두고 아래에서 저장·로그인 함수만 서버용으로 갈아끼워요.
 * ========================================================= */
var CLOUD = !!(window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey && window.firebase);
window.CLOUD = CLOUD;

if(CLOUD){ (function(){
  firebase.initializeApp(window.FIREBASE_CONFIG);
  const auth = firebase.auth(), db = firebase.firestore(), FV = firebase.firestore.FieldValue;
  let uid = null, unsub = null, lastSynced = {}, userSynced = '', sessionFor = null, sessionP = null, pendingProfile = null, ready = false, pendingRender = false;

  /* ---------- 작은 도우미 ---------- */
  const stable = v => JSON.stringify(v, (k, x) => (x && typeof x==='object' && !Array.isArray(x)) ? Object.keys(x).sort().reduce((o,key)=>(o[key]=x[key],o), {}) : x);
  const same = (a, b) => stable(a) === stable(b);
  const hueOf = s => { let h = 0; for(const c of String(s)) h = (h*31 + c.charCodeAt(0)) % 360; return h; };
  const waitFor = (fn, ms=6000) => new Promise(res => { const t0 = Date.now(); (function tick(){ const v = fn(); if(v || Date.now()-t0>ms) res(v); else setTimeout(tick, 100); })(); });
  const myInfo = () => ({name: state.user.name, bank: state.user.bank||'', acct: state.user.acct||''});
  const errMsg = e => {
    const c = (e && e.code) || '';
    if(/invalid-credential|user-not-found|wrong-password/.test(c)) return '이메일 또는 비밀번호가 맞지 않아요.';
    if(c==='auth/email-already-in-use') return '이미 가입된 이메일이에요. 로그인해주세요.';
    if(c==='auth/weak-password') return '비밀번호는 8자 이상으로 입력해주세요.';
    if(c==='auth/invalid-email') return '이메일 형식이 올바르지 않아요.';
    if(c==='auth/too-many-requests') return '시도가 너무 많아요. 잠시 뒤에 다시 해주세요.';
    if(c==='auth/network-request-failed') return '네트워크 연결을 확인해주세요.';
    if(c==='auth/requires-recent-login') return '보안을 위해 다시 로그인한 뒤 시도해주세요.';
    if(c==='permission-denied') return '서버 접근 권한이 없어요. (Firestore 규칙을 확인해주세요)';
    return '문제가 생겼어요. (' + (c || (e && e.message) || '알 수 없음') + ')';
  };

  /* ---------- 'me' ↔ uid 변환 ---------- */
  function toLocal(d){
    const m = JSON.parse(JSON.stringify(d)), id = x => x===uid ? 'me' : x;
    m.owner = id(m.owner); m.members = (m.members||[]).map(id);
    m.avail = Object.fromEntries(Object.entries(m.avail||{}).map(([k,v])=>[id(k), v]));
    m.expenses = (m.expenses||[]).map(e=>({...e, payer:id(e.payer), participants:(e.participants||[]).map(id)}));
    m.chat = (m.chat||[]).map(c=>({...c, who:id(c.who)}));
    m.paidBy = Object.fromEntries(Object.entries(m.paidBy||{}).map(([k,v])=>[id(k), v]));
    m.polls = Object.fromEntries(Object.entries(m.polls||{}).map(([pid,p])=>[pid, {...p, votes:Object.fromEntries(Object.entries(p.votes||{}).map(([k,v])=>[id(k), v]))}]));
    m.candidates = m.candidates||[]; m.memberInfo = m.memberInfo||{};
    return m;
  }
  function toRemote(m){
    const r = JSON.parse(JSON.stringify(m)), id = x => x==='me' ? uid : x;
    delete r.id;
    r.owner = id(r.owner); r.members = (r.members||[]).map(id);
    r.avail = Object.fromEntries(Object.entries(r.avail||{}).map(([k,v])=>[id(k), v]));
    r.expenses = (r.expenses||[]).map(e=>({...e, payer:id(e.payer), participants:(e.participants||[]).map(id)}));
    r.chat = (r.chat||[]).map(c=>({...c, who:id(c.who)}));
    r.paidBy = Object.fromEntries(Object.entries(r.paidBy||{}).map(([k,v])=>[id(k), v]));
    r.polls = Object.fromEntries(Object.entries(r.polls||{}).map(([pid,p])=>[pid, {...p, votes:Object.fromEntries(Object.entries(p.votes||{}).map(([k,v])=>[id(k), v]))}]));
    r.memberIds = r.members.slice();
    return r;
  }
  /* 서로 다른 사람이 동시에 고쳐도 덜 덮어쓰도록, 바뀐 항목만 골라서 보내요 */
  function diffMeeting(prev, next){
    const upd = {};
    for(const k of Object.keys(next)){
      if(k==='avail' || k==='memberInfo' || k==='paidBy'){
        const a = prev[k]||{}, b = next[k]||{};
        for(const u of Object.keys(b)) if(!same(a[u], b[u])) upd[k+'.'+u] = b[u];
        for(const u of Object.keys(a)) if(!(u in b)) upd[k+'.'+u] = FV.delete();
      } else if(k==='polls'){
        const a = prev.polls||{}, b = next.polls||{};
        for(const pid of Object.keys(b)){
          if(!a[pid]) upd['polls.'+pid] = b[pid];
          else { const av = a[pid].votes||{}, bv = b[pid].votes||{};
            for(const u of Object.keys(bv)) if(!same(av[u], bv[u])) upd['polls.'+pid+'.votes.'+u] = bv[u];
            for(const u of Object.keys(av)) if(!(u in bv)) upd['polls.'+pid+'.votes.'+u] = FV.delete(); }
        }
      } else if(k==='chat' && Array.isArray(prev.chat) && next.chat.length>=prev.chat.length && same(next.chat.slice(0,prev.chat.length), prev.chat)){
        const add = next.chat.slice(prev.chat.length); if(add.length) upd.chat = FV.arrayUnion(...add);
      } else if(!same(prev[k], next[k])) upd[k] = next[k];
    }
    for(const k of Object.keys(prev)) if(!(k in next)) upd[k] = FV.delete();
    return upd;
  }
  const inviteOf = m => ({meetingId:m.id, code:m.code, name:m.name, desc:m.desc||'', place:m.place||'', photo:m.photo||'', periodStart:m.periodStart, periodEnd:m.periodEnd, ownerId:uid, ownerName:state.user.name});

  /* 참여자 이름·계좌를 PEOPLE 에 채워서 기존 화면 코드가 그대로 쓰게 해요 */
  function registerPeople(list){
    list.forEach(m=>Object.entries(m.memberInfo||{}).forEach(([u,i])=>{
      if(u===uid) return;
      const h = hueOf(u);
      PEOPLE[u] = {name:i.name||'참여자', emoji:'🙂', bg:`hsl(${h} 60% 90%)`, bank:i.bank||'', acct:i.acct||''};
    }));
  }

  /* ---------- 화면 다시 그리기(입력 중이면 잠깐 미뤄요) ---------- */
  function safeRerender(){
    if(!state || !ready) return;
    const a = document.activeElement, typing = a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
    const {name, id} = parseRoute();
    const chatLive = name==='chat' && typeof refreshChatMsgs==='function' && qs('#msgs');
    if(!chatLive && (typing || (typeof drag !== 'undefined' && drag))){ pendingRender = true; return; }
    if(name==='chat' && typeof refreshChatMsgs==='function' && qs('#msgs')){      // 채팅: 입력 중에도 새 메시지를 바로 보여줘요
      const near = window.innerHeight + window.scrollY >= document.body.scrollHeight - 160;
      if(refreshChatMsgs(id)){ if(near) window.scrollTo({top:document.body.scrollHeight}); return; }
    }
    PUBLIC_ROUTES.includes(name) ? renderPage() : rerender();
  }
  document.addEventListener('focusout', () => { if(pendingRender){ pendingRender = false; setTimeout(safeRerender, 150); } });

  /* ---------- 다른 사람의 새 채팅: 그 채팅방이 아닌 화면이면 위에 잠깐 띄워요 ---------- */
  function notifyNewChats(list, oldN){
    const {name, id} = parseRoute();
    list.forEach(m=>{
      const was = oldN[m.id]; if(was===undefined) return;
      const fresh = (m.chat||[]).slice(was).filter(c=>c.who!=='me' && c.who!=='sys'); if(!fresh.length) return;
      if(name==='chat' && id===m.id) return;
      const last = fresh[fresh.length-1]; if(typeof showChatBanner==='function') showChatBanner(m, last.who, typeof chatPreview==='function' ? chatPreview(last) : last.text);
    });
  }

  /* ---------- 로그인 상태 시작 ---------- */
  function userDoc(){ const u = state.user; return {name:u.name, email:u.email, photo:u.photo||null, bank:u.bank||'', acct:u.acct||'', notif:state.notif, notices:state.notices}; }
  function ensureSession(user){
    if(sessionFor===user.uid && sessionP) return sessionP;
    sessionFor = user.uid; uid = user.uid;
    return sessionP = (async () => {
      const ref = db.collection('users').doc(uid); let snap = await ref.get(), u;
      if(snap.exists) u = snap.data();
      else {
        u = {name:(pendingProfile&&pendingProfile.name) || (user.email||'').split('@')[0] || '사용자', email:user.email||'', photo:null, bank:(pendingProfile&&pendingProfile.bank)||'', acct:(pendingProfile&&pendingProfile.acct)||'', notif:{invite:true, schedule:true, settle:true}, notices:[]};
        await ref.set(u);
      }
      pendingProfile = null;
      state = {user:{name:u.name, email:u.email||user.email, photo:u.photo||null, bank:u.bank||'', acct:u.acct||''}, notif:u.notif||{invite:true, schedule:true, settle:true}, notices:u.notices||[], meetings:[]};
      if(!state.user.acct){ delete state.user.bank; delete state.user.acct; }
      userSynced = stable(userDoc()); lastSynced = {};
      PEOPLE.me = {name:state.user.name, emoji:'🙂', bg:'#fdf4cf', bank:state.user.bank||'', acct:state.user.acct||''};
      await new Promise(res => {
        let first = true;
        unsub = db.collection('meetings').where('memberIds','array-contains',uid).onSnapshot(snap => {
          if(!state || uid!==user.uid) return;
          const locals = snap.docs.map(d=>toLocal({id:d.id, ...d.data()})).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0));
          const oldN = Object.fromEntries((state.meetings||[]).map(m=>[m.id,(m.chat||[]).length]));
          state.meetings = locals; lastSynced = {}; locals.forEach(m=>{ lastSynced[m.id] = toRemote(m); });
          registerPeople(locals);
          if(!first) notifyNewChats(locals, oldN);
          if(first){ first = false; res(); } else if(!snap.metadata.hasPendingWrites) safeRerender();
        }, e => { console.error(e); if(typeof showToast==='function') showToast(errMsg(e)); if(first){ first = false; res(); } });
      });
    })();
  }
  const readyP = new Promise(res => {
    auth.onAuthStateChanged(async user => {
      if(user){ try{ await ensureSession(user); }catch(e){ console.error(e); state = null; } }
      else { if(unsub){ unsub(); unsub = null; } state = null; uid = null; sessionFor = null; sessionP = null; }
      if(!ready){ ready = true; res(); }
    });
  });
  window.refreshMeetings = async function(){
    if(!state || !uid) return;
    const snap = await db.collection('meetings').where('memberIds','array-contains',uid).get({source:'server'});
    const locals = snap.docs.map(d=>toLocal({id:d.id, ...d.data()})).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0));
    state.meetings = locals; lastSynced = {}; locals.forEach(m=>{ lastSynced[m.id] = toRemote(m); });
    registerPeople(locals);
  };
  window.cloudReady = readyP;

  /* 준비되기 전의 renderPage 는 무시(로그인 화면이 깜빡이지 않게) */
  const _renderPage = window.renderPage;
  window.renderPage = function(){ if(ready) _renderPage(); };

  /* ---------- 저장: 바뀐 것만 서버로 ---------- */
  /* 나가기: 참여자 목록에서 빼고, 그 사람의 가능 시간·송금 체크·지출 부담을 함께 지워요 (결제한 지출은 정산에서 제외) */
  async function leaveMeeting(id, prev){
    const ref = db.collection('meetings').doc(id), myName = (state && state.user && state.user.name) || (prev && prev.memberInfo && prev.memberInfo[uid] && prev.memberInfo[uid].name) || '참여자';
    await db.runTransaction(async tx => {
      const s = await tx.get(ref); if(!s.exists) return; const d = s.data(), exps = d.expenses || [];
      const kept = exps.filter(e=>e.payer!==uid).map(e=>({...e, participants:(e.participants||[]).filter(p=>p!==uid)})).filter(e=>e.participants.length);
      const dropped = exps.length - kept.length;
      tx.update(ref, {memberIds:FV.arrayRemove(uid), members:FV.arrayRemove(uid), ['avail.'+uid]:FV.delete(), ['memberInfo.'+uid]:FV.delete(), ['paidBy.'+uid]:FV.delete(),
        expenses:kept, chat:FV.arrayUnion({who:'sys', text:`${myName}님이 모임을 나갔어요.${dropped?` (결제·부담 지출 ${dropped}건은 정산에서 제외돼요)`:''}`, t:Date.now()})});
    });
  }
  window.save = function(){
    if(!state || !uid) return true;
    const fail = e => { console.error(e); showToast(errMsg(e)); };
    const ud = stable(userDoc());
    if(ud !== userSynced){ userSynced = ud; db.collection('users').doc(uid).set(userDoc()).catch(fail); }
    const info = myInfo(), seen = new Set();
    for(const m of state.meetings){
      seen.add(m.id);
      if(m.members.includes('me')){ m.memberInfo = m.memberInfo||{}; m.memberInfo[uid] = info; }
      const next = toRemote(m), prev = lastSynced[m.id];
      if(!prev){
        if(m.owner!=='me') continue;
        const b = db.batch(); b.set(db.collection('meetings').doc(m.id), next); b.set(db.collection('invites').doc(m.code), inviteOf(m));
        b.commit().catch(fail); lastSynced[m.id] = next; continue;
      }
      const upd = diffMeeting(prev, next);
      if(Object.keys(upd).length){
        db.collection('meetings').doc(m.id).update(upd).catch(fail); lastSynced[m.id] = next;
        if(m.owner==='me' && ['name','desc','place','photo','periodStart','periodEnd'].some(k=>!same(prev[k], next[k]))) db.collection('invites').doc(m.code).set(inviteOf(m), {merge:true}).catch(fail);
      }
    }
    for(const id of Object.keys(lastSynced)){
      if(seen.has(id)) continue;
      const prev = lastSynced[id]; delete lastSynced[id];
      if(prev.owner===uid){ const b = db.batch(); b.delete(db.collection('meetings').doc(id)); if(prev.code) b.delete(db.collection('invites').doc(prev.code)); b.commit().catch(fail); }
      else leaveMeeting(id, prev).catch(fail);   // 방장이 아니면 "나가기" 
    }
    return true;
  };

  /* ---------- 계정 ---------- */
  window.signUp = async function(email, name, password, bank='', acct=''){
    email = email.trim().toLowerCase(); name = name.trim();
    if(!isValidEmail(email)) return {ok:false, message:'이메일 형식이 올바르지 않아요.'};
    if(!name) return {ok:false, message:'닉네임을 입력해주세요.'};
    if(name.length>20) return {ok:false, message:'닉네임은 20자 이하로 입력해주세요.'};
    if(password.length<8) return {ok:false, message:'비밀번호는 8자 이상이어야 해요.'};
    const chk = validateAccount(bank, acct); if(!chk.ok) return chk;
    try{
      pendingProfile = {name, bank:chk.bank, acct:chk.acct}; resetUiState();
      const cred = await auth.createUserWithEmailAndPassword(email, password);
      await ensureSession(cred.user);
      return {ok:true};
    }catch(e){ pendingProfile = null; return {ok:false, message:errMsg(e)}; }
  };
  window.logIn = async function(email, password){
    email = email.trim().toLowerCase();
    if(!isValidEmail(email)) return {ok:false, message:'이메일 형식이 올바르지 않아요.'};
    if(!password) return {ok:false, message:'비밀번호를 입력해주세요.'};
    try{ resetUiState(); const cred = await auth.signInWithEmailAndPassword(email, password); await ensureSession(cred.user); return {ok:true}; }
    catch(e){ return {ok:false, message:errMsg(e)}; }
  };
  window.logOut = function(){ if(unsub){ unsub(); unsub = null; } state = null; uid = null; sessionFor = null; sessionP = null; lastSynced = {}; resetUiState(); auth.signOut().catch(()=>{}); };
  window.changePassword = async function(current, next){
    try{
      const u = auth.currentUser;
      await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, current));
      await u.updatePassword(next); return {ok:true};
    }catch(e){ return {ok:false, message: /invalid-credential|wrong-password/.test(e.code||'') ? '현재 비밀번호가 맞지 않아요.' : errMsg(e)}; }
  };
  window.deleteCurrentAccount = async function(){
    try{
      const u = auth.currentUser, b = db.batch();
      for(const m of state.meetings.filter(m=>m.owner!=='me')) await leaveMeeting(m.id, m);      // 남의 모임에서는 '나가기'와 같이 가능 시간·지출 부담도 정리
      state.meetings.forEach(m=>{
        const ref = db.collection('meetings').doc(m.id);
        if(m.owner==='me'){ b.delete(ref); if(m.code) b.delete(db.collection('invites').doc(m.code)); }
      });
      b.delete(db.collection('users').doc(uid));
      await b.commit(); await u.delete(); window.logOut(); return {ok:true};
    }catch(e){ return {ok:false, message:errMsg(e)}; }
  };

  /* ---------- 초대 코드로 참여 ---------- */
  const _join = screens.join;
  screens.join = function(code){
    code = (code||'').toLowerCase();
    if(state.meetings.find(x=>x.code===code)) return _join(code);        // 이미 참여 중
    const inv = uiState.invites = uiState.invites || {};
    if(!(code in inv)){
      inv[code] = undefined;
      db.collection('invites').doc(code).get().then(s => { inv[code] = s.exists ? s.data() : null; rerender(); }).catch(e => { inv[code] = null; showToast(errMsg(e)); rerender(); });
    }
    const head = pageHeader({title:'초대 코드 접속', back:'#/', bell:false, center:true});
    if(inv[code]===undefined) return `<div class="screen nonav">${head}<div class="empty" style="margin-top:60px"><div class="em">⏳</div><b>초대 정보를 불러오는 중이에요…</b></div></div>`;
    if(inv[code]===null) return `<div class="screen nonav">${head}<div class="empty" style="margin-top:40px"><div class="em">🔍</div><b>초대 정보를 찾을 수 없어요</b><p class="desc">초대 코드가 올바른지 확인해주세요.</p></div><button class="btn s" onclick="goTo('#/')">홈으로</button></div>`;
    const v = inv[code];
    return `<div class="screen nonav">${head}
    <div class="center" style="margin:10px 0 22px"><div class="blob">${photoBox(v.photo,88,`<div class="bigico">${icon('users',44)}</div>`)}</div>
    <div class="ttl">[${escapeHtml(v.name)}]<br>초대장이 도착했어요!</div><p class="desc">아래 정보를 확인하고,<br>참여 여부를 선택해주세요.</p></div>
    <div class="card"><div class="mcard">${photoBox(v.photo,58,`<div class="bigico" style="width:58px;height:58px;border-radius:16px;background:var(--mint-ll);box-shadow:none">${icon('calp',30)}</div>`)}
     <div><h3 style="font-size:16px">${escapeHtml(v.name)}</h3><div class="muted" style="font-size:12.5px;margin-top:3px">${escapeHtml(v.desc||'')}</div></div></div>
     <div class="hr"></div>
     <div class="meta" style="font-size:13px">${icon('pin',15)} ${escapeHtml(v.place||'장소 미정')}</div>
     <div class="meta" style="font-size:13px">${icon('cal',15)} 일정 등록 기간 ${formatDateShort(v.periodStart)} ~ ${formatDateShort(v.periodEnd)}</div>
     <div class="meta" style="font-size:13px">${icon('users',15)} 방장 ${escapeHtml(v.ownerName||'')}</div></div>
    <div style="height:8px"></div>
    <button class="btn p" onclick="joinMeeting('${v.meetingId}')">참여하기</button><button class="btn o" onclick="goTo('#/')">참여 취소</button></div>`;
  };
  window.joinMeeting = async function(mid){
    if(!state) return;
    try{
      await db.collection('meetings').doc(mid).update({
        memberIds: FV.arrayUnion(uid), members: FV.arrayUnion(uid), ['memberInfo.'+uid]: myInfo(),
        chat: FV.arrayUnion({who:'sys', text:`${state.user.name}님이 모임에 참여했어요.`, t:Date.now()})
      });
    }catch(e){ return showToast(errMsg(e)); }
    const m = await waitFor(() => findMeeting(mid));
    if(!m) return showToast('참여는 됐지만 불러오지 못했어요. 새로고침해주세요.');
    state.notices.forEach(n=>{ if(n.link==='#/join/'+m.code) n.read = true; });
    save(); showToast('모임에 참여했어요!'); goTo('#/joined/'+mid);
  };
})(); }
