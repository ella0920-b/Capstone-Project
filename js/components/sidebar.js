/* =========================================================
 * sidebar.js — PC(768px 이상) 왼쪽 사이드바. 모바일에서는 CSS로 숨기고 하단 탭을 써요.
 * ========================================================= */
/* 지금 화면이 어느 메뉴에 속하는지 */
function navGroupOf(routeName){
  if(['home','notices'].includes(routeName)) return 'home';
  if(['my','profile','notif','account','bank','history'].includes(routeName)) return 'my';
  return 'meet';
}
function renderSidebar(routeName){
  const el = qs('#sidebar');
  if(!state || PUBLIC_ROUTES.includes(routeName)){ el.innerHTML = ''; document.body.classList.remove('has-side'); return; }
  document.body.classList.add('has-side');
  const group = navGroupOf(routeName);
  const item = (key, ic, label, href) => `<button class="side-item ${group===key?'on':''}" onclick="goTo('${href}')">${icon(ic,21)}<span>${label}</span></button>`;
  el.innerHTML = `<div class="side-logo">${logoMark(32)}<span><b>MEET</b>PICK</span></div>
    <button class="btn p side-create" onclick="goTo('#/create')">${icon('plus',18)} 모임 만들기</button>
    <nav class="side-nav">${item('home','home','홈','#/')}${item('meet','users','내 모임','#/meetings')}${item('my','user','MY','#/my')}
     <button class="side-item ${routeName==='notices'?'on':''}" onclick="goTo('#/notices')">${icon('bell',21)}<span>알림</span>${hasUnreadNotice()?'<i class="side-dot"></i>':''}</button></nav>
    <div class="side-user" id="sideUser" onclick="toggleSideMenu(event)" aria-haspopup="true">
     <div class="side-menu" id="sideMenu"><button onclick="goTo('#/profile')">${icon('user',17)} 프로필 관리</button><button class="out" onclick="logout()">${icon('logout',17)} 로그아웃</button></div>
     ${avatar('me',36,true)}<div style="flex:1"><b>${escapeHtml(state.user.name)}님</b><small>${escapeHtml(state.user.email)}</small></div><span class="side-caret">${icon('chev',15,'transform:rotate(-90deg)')}</span></div>`;
}
/* 닉네임(내 정보)을 누르면 프로필 관리 · 로그아웃 메뉴가 열려요. 바깥을 누르면 닫혀요 */
function toggleSideMenu(e){ e.stopPropagation(); const m = qs('#sideMenu'); if(m) m.classList.toggle('on'); }
document.addEventListener('click', e=>{ const m = qs('#sideMenu'); if(m && m.classList.contains('on') && !e.target.closest('#sideMenu')) m.classList.remove('on'); });
