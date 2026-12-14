/* =========================================================
 * storage.js — LocalStorage 저장 + 데모 계정 관리
 *
 *  ※ 이 앱은 서버가 없어요. 모든 데이터는 "이 브라우저"의 LocalStorage에만 저장돼요.
 *  ※ 로그인/회원가입은 화면 흐름을 보여주는 "데모"예요. 비밀번호도 이 브라우저에만 남고,
 *    간단한 변환(해시)만 거치므로 실제 보안 기능이 아니에요. 실제 비밀번호를 쓰지 마세요.
 *
 *  저장 키
 *    meetpick.accounts.v2        가입한 계정 목록  { 이메일: {name, pwHash, createdAt} }
 *    meetpick.session.v2         지금 로그인한 이메일
 *    meetpick.data.v2:<이메일>    그 계정의 모임·알림·설정 (= state)
 *
 *  이름 사전 (처음 보는 분을 위해)
 *    state     로그인한 사람의 앱 데이터 (모임 목록, 알림, 내 정보)
 *    uiState   화면에서만 잠깐 쓰는 값 (선택한 날짜, 탭 등). 저장하지 않아요.
 *    screens   화면 이름 → 화면을 그리는 함수  (screens.home, screens.meeting ...)
 *    findMeeting(id) 모임 id로 모임 찾기       personName(id) 사람 id로 이름 찾기
 * ========================================================= */
const ACCOUNTS_KEY = 'meetpick.accounts.v2';
const SESSION_KEY = 'meetpick.session.v2';
const DATA_KEY_PREFIX = 'meetpick.data.v2:';
const DEMO_EMAIL = 'demo@meetpick.com';
const DEMO_PASSWORD = 'demo1234';

let state = null;        // 로그인 전에는 null
const uiState = {};      // 화면 임시 상태

/* ---------- 읽기/쓰기 기본 ---------- */
function readJson(key, fallback){ try{ const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; }catch(e){ return fallback; } }
function writeJson(key, value){ try{ localStorage.setItem(key, JSON.stringify(value)); return true; }catch(e){ return false; } }

/* ---------- 계정 ---------- */
const getAccounts = () => readJson(ACCOUNTS_KEY, {});
const saveAccounts = accounts => writeJson(ACCOUNTS_KEY, accounts);
const currentEmail = () => { try{ return localStorage.getItem(SESSION_KEY) || ''; }catch(e){ return ''; } };
const dataKeyOf = email => DATA_KEY_PREFIX + email;
const isValidEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

/* 비밀번호를 그대로 저장하지 않으려는 간단한 변환 (데모용, 보안 기능 아님) */
function hashPassword(email, password){
  const text = email + '|' + password + '|meetpick-demo';
  let h = 5381; for(let i=0;i<text.length;i++) h = ((h*33) ^ text.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/* 체험 계정(demo@meetpick.com / demo1234)이 없으면 만들어 둠 */
function ensureDemoAccount(){
  const accounts = getAccounts();
  if(!accounts[DEMO_EMAIL]){ accounts[DEMO_EMAIL] = {name:'김은지', pwHash:hashPassword(DEMO_EMAIL, DEMO_PASSWORD), createdAt:Date.now()}; saveAccounts(accounts); }
}

/* 새 계정의 빈 데이터 (모임 없음 → "빈 화면" 안내를 볼 수 있어요) */
const createEmptyData = (name, email) => ({
  user: {name, email, photo:null},
  notif: {invite:true, schedule:true, settle:true},
  notices: [], meetings: []
});

/* 로그인한 계정의 데이터를 LocalStorage에서 불러와 state에 담기 */
function loadStateForCurrentUser(){
  const email = currentEmail(), account = getAccounts()[email];
  if(!email || !account){ state = null; return; }
  let data = readJson(dataKeyOf(email), null);
  if(!data){ data = email===DEMO_EMAIL ? createSampleData() : createEmptyData(account.name, email); }
  data.user = data.user || {name:account.name, email, photo:null};
  data.user.email = email;
  data.notices = data.notices || []; data.meetings = data.meetings || [];
  data.notif = data.notif || {invite:true, schedule:true, settle:true};
  data.meetings.forEach(m=>{ for(const k in m.avail) m.avail[k] = normalizeAvailability(m.avail[k], m.candidates); });
  state = data;
  save();
}

/* 현재 state를 LocalStorage에 저장. 사진이 너무 많아 공간이 부족하면 false */
function save(){
  if(!state || !state.user) return true;
  const ok = writeJson(dataKeyOf(state.user.email), state);
  if(!ok && typeof showToast==='function') showToast('저장 공간이 부족해요. 영수증 사진을 줄여주세요.');
  return ok;
}

function resetUiState(){ Object.keys(uiState).forEach(k=>delete uiState[k]); }

/* 회원가입: 성공하면 바로 로그인 상태로 */
function signUp(email, name, password, bank='', acct=''){
  email = email.trim().toLowerCase(); name = name.trim();
  if(!isValidEmail(email)) return {ok:false, message:'이메일 형식이 올바르지 않아요.'};
  if(!name) return {ok:false, message:'닉네임을 입력해주세요.'};
  if(name.length>20) return {ok:false, message:'닉네임은 20자 이하로 입력해주세요.'};
  if(password.length<8) return {ok:false, message:'비밀번호는 8자 이상이어야 해요.'};
  const bankCheck = validateAccount(bank, acct); if(!bankCheck.ok) return bankCheck;
  const accounts = getAccounts();
  if(accounts[email]) return {ok:false, message:'이미 가입된 이메일이에요. 로그인해주세요.'};
  accounts[email] = {name, pwHash:hashPassword(email, password), createdAt:Date.now()};
  if(!saveAccounts(accounts)) return {ok:false, message:'저장 공간이 부족해서 가입할 수 없어요.'};
  localStorage.setItem(SESSION_KEY, email); resetUiState(); loadStateForCurrentUser();
  if(bankCheck.acct){ state.user.bank = bankCheck.bank; state.user.acct = bankCheck.acct; save(); }
  return {ok:true};
}

/* 계좌번호 검사(선택 항목): 둘 다 비워두면 통과, 하나만 쓰면 안내 */
function validateAccount(bank, acct){
  bank = (bank||'').trim(); acct = (acct||'').trim();
  if(!bank && !acct) return {ok:true, bank:'', acct:''};
  if(!bank) return {ok:false, message:'은행을 선택해주세요.'};
  if(!acct) return {ok:false, message:'계좌번호를 입력해주세요.'};
  if(!/^[\d-]{8,20}$/.test(acct) || (acct.match(/\d/g)||[]).length<8) return {ok:false, message:'계좌번호는 숫자와 -(하이픈)으로 8자 이상 입력해주세요.'};
  return {ok:true, bank, acct};
}

/* 로그인 */
function logIn(email, password){
  email = email.trim().toLowerCase();
  if(!isValidEmail(email)) return {ok:false, message:'이메일 형식이 올바르지 않아요.'};
  if(!password) return {ok:false, message:'비밀번호를 입력해주세요.'};
  const account = getAccounts()[email];
  if(!account || account.pwHash !== hashPassword(email, password)) return {ok:false, message:'이메일 또는 비밀번호가 맞지 않아요.'};
  localStorage.setItem(SESSION_KEY, email); resetUiState(); loadStateForCurrentUser();
  return {ok:true};
}

function logOut(){ try{ localStorage.removeItem(SESSION_KEY); }catch(e){} state = null; resetUiState(); }

/* 비밀번호 변경 (현재 비밀번호 확인) */
function changePassword(current, next){
  const email = state.user.email, accounts = getAccounts();
  if(accounts[email].pwHash !== hashPassword(email, current)) return {ok:false, message:'현재 비밀번호가 맞지 않아요.'};
  accounts[email].pwHash = hashPassword(email, next); saveAccounts(accounts);
  return {ok:true};
}

/* 회원 탈퇴: 계정과 그 계정의 데이터를 모두 지움 */
function deleteCurrentAccount(){
  const email = state.user.email, accounts = getAccounts();
  delete accounts[email]; saveAccounts(accounts);
  try{ localStorage.removeItem(dataKeyOf(email)); }catch(e){}
  logOut();
}

/* ---------- 자주 쓰는 조회 도우미 ---------- */
const personName = id => id==='me' ? state.user.name : (PEOPLE[id]?.name || id);
const findMeeting = id => state.meetings.find(m => m.id===id);
const isMember = m => m.members.includes('me');
const myMeetings = () => state.meetings.filter(isMember);
const meetingWhenText = m => m.confirmed ? `${formatDateDot(m.confirmed.date)} ${formatTime(m.confirmed.time)}` : '일정 조율 중';
/* 새 알림 만들기 (알림 설정에서 꺼둔 종류는 만들지 않아요) */
function addNotice(type, text, sub, link){
  if(state.notif && state.notif[type]===false) return;
  state.notices.unshift({id:makeId(), type, text, sub, link, t:Date.now(), read:false});
  state.notices = state.notices.slice(0, 40);
}
