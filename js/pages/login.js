/* =========================================================
 * login.js — 로그인 / 회원가입 화면 (데모, LocalStorage 기반)
 * ========================================================= */
screens.login = () => `<div class="login">
  <div class="center"><div class="blob" style="margin-bottom:10px">${logoBig}</div>
  <div class="logo" style="font-size:32px;margin-top:14px">MEETPICK</div>
  <p class="desc">모임 일정 조율부터 정산까지, 밋픽과 함께해요!</p></div>
  <form style="margin-top:32px" onsubmit="event.preventDefault();doLogin()" novalidate>
   <div class="field"><label>이메일</label><input class="inp" id="lgEmail" type="email" autocomplete="username" placeholder="이메일을 입력해주세요" maxlength="60"></div>
   <div class="field"><label>비밀번호</label><input class="inp" id="lgPw" type="password" autocomplete="current-password" placeholder="비밀번호를 입력해주세요" maxlength="40"></div>
   <div class="errmsg" id="lgErr"></div>
   <button class="btn p" type="submit">로그인</button>
   <button class="btn o" type="button" onclick="goTo('#/signup')">회원가입</button>
  </form>
  <div class="hint" style="${window.CLOUD?'display:none':''}"><b>체험 계정</b> ${DEMO_EMAIL} / ${DEMO_PASSWORD}<br>예시 모임이 들어 있어요. 데이터는 이 브라우저에만 저장돼요.
   <button class="linkbtn" style="margin-top:8px" onclick="fillDemoLogin()"><b>체험 계정으로 로그인</b></button></div>
</div>`;

screens.signup = () => `<div class="login">
  <div class="center"><div class="blob" style="margin-bottom:6px">${logoBig}</div>
  <div class="ttl" style="margin-top:10px">회원가입</div>
  <p class="desc">이메일과 닉네임, 비밀번호만 있으면 돼요</p></div>
  <form style="margin-top:24px" onsubmit="event.preventDefault();doSignUp()" novalidate>
   <div class="field"><label>이메일 <span class="req">*</span></label><input class="inp" id="suEmail" type="email" autocomplete="username" placeholder="example@meetpick.com" maxlength="60"></div>
   <div class="field"><label>닉네임 <span class="req">*</span></label><input class="inp" id="suName" maxlength="20" placeholder="모임에서 보여질 이름 (20자 이하)"></div>
   <div class="field"><label>비밀번호 <span class="req">*</span></label><input class="inp" id="suPw" type="password" autocomplete="new-password" placeholder="8자 이상" maxlength="40"></div>
   <div class="field"><label>비밀번호 확인 <span class="req">*</span></label><input class="inp" id="suPw2" type="password" autocomplete="new-password" placeholder="비밀번호를 한 번 더 입력해주세요" maxlength="40"></div>
   <div class="field acctbox"><label>정산 계좌 <span class="opt">(선택)</span></label>
    ${bankFields('su','','')}
    <p class="tiny" style="margin-top:8px;line-height:1.55">${icon('shield',13,'vertical-align:-2px;color:var(--mint-d)')} 정산을 더 편리하게 하기 위한 기능일 뿐, <b>필수가 아니에요.</b> 입력하지 않아도 가입·이용에 아무 문제 없고, 나중에 마이 &gt; 계정 설정 &gt; 계좌 관리에서 넣어도 돼요.</p></div>
   <div class="errmsg" id="suErr"></div>
   <button class="btn p" type="submit">가입하기</button>
   <button class="btn o" type="button" onclick="goTo('#/login')">로그인으로 돌아가기</button>
  </form>
  <p class="tiny center" style="margin-top:14px;line-height:1.6">데모 앱이라 가입 정보는 이 브라우저에만 저장돼요.<br>실제 사용 중인 비밀번호는 쓰지 마세요.</p>
</div>`;

/* 로그인 버튼 */
async function doLogin(){
  const result = await logIn(qs('#lgEmail').value, qs('#lgPw').value);
  if(!result.ok){ qs('#lgErr').textContent = result.message; return; }
  finishLogin('로그인되었어요!');
}
function fillDemoLogin(){ qs('#lgEmail').value = DEMO_EMAIL; qs('#lgPw').value = DEMO_PASSWORD; doLogin(); }

/* 회원가입 버튼 */
async function doSignUp(){
  const email = qs('#suEmail').value, name = qs('#suName').value, pw = qs('#suPw').value, pw2 = qs('#suPw2').value;
  const err = msg => { qs('#suErr').textContent = msg; };
  if(!email.trim()) return err('이메일을 입력해주세요.');
  if(pw !== pw2) return err('비밀번호가 서로 달라요.');
  const result = await signUp(email, name, pw, qs('#suBank').value, qs('#suAcct').value);
  if(!result.ok) return err(result.message);
  finishLogin('가입이 완료되었어요! 환영해요 🎉');
}

/* 로그인 성공 뒤: 초대 링크로 들어오던 중이었다면 그 화면으로 */
function finishLogin(message){
  const pending = sessionStorage.getItem('pending'); sessionStorage.removeItem('pending');
  goTo(pending || '#/');
  showToast(message);
}
