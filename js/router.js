/* =========================================================
 * router.js — 주소(#/...)에 맞는 화면을 그려주는 곳
 *   #/home, #/meeting/<모임id>, #/chat/<모임id> ... 처럼 "#/화면이름/값" 형태예요.
 *   screens 객체에 화면 함수를 등록해 두고, 주소가 바뀌면 renderPage()가 알맞은 함수를 불러요.
 *   로그인하지 않았으면 로그인 화면으로 보내요.
 * ========================================================= */
const screens = {};                         // 화면 이름 → 화면 그리는 함수
const PUBLIC_ROUTES = ['login', 'signup'];  // 로그인 없이 볼 수 있는 화면
let lastHash = null;

/* 주소 이동 (같은 주소면 다시 그리기) */
function goTo(h){ if(location.hash === h) renderPage(); else location.hash = h; }

/* '#/meeting/m1' → {name:'meeting', id:'m1'} */
function parseRoute(){ const p = (location.hash||'#/').slice(2).split('/'); return {name:p[0]||'home', id:p[1]}; }

/* 화면 전체를 새로 그림 */
function renderPage(){
  const {name, id} = parseRoute();
  if(!state && !PUBLIC_ROUTES.includes(name)){        // 로그인 안 함 → 로그인 화면
    if(name==='join') sessionStorage.setItem('pending', location.hash);   // 초대 링크는 로그인 뒤에 이어서
    location.replace('#/login'); return;
  }
  if(state && PUBLIC_ROUTES.includes(name)){ location.replace('#/'); return; }
  const draw = screens[name] || screens.home;
  if(name!=='chat'){ clearInterval(uiState.aiT); uiState.ai = false; }
  document.getElementById('app').innerHTML = draw(id);
  renderSidebar(name);
  const changed = location.hash !== lastHash; lastHash = location.hash;
  if(changed){ window.scrollTo(0,0); closeModal(); if(name==='chat') setTimeout(()=>window.scrollTo(0,document.body.scrollHeight),0); }
}

/* 스크롤 위치를 유지한 채 현재 화면만 다시 그림 */
function rerender(){
  const y = window.scrollY, {name, id} = parseRoute();
  document.getElementById('app').innerHTML = (screens[name] || screens.home)(id);
  renderSidebar(name);
  window.scrollTo(0, y);
}

/* 없는 모임/주소일 때 보여주는 화면 */
function notFound(){ return `<div class="screen nonav">${pageHeader({title:'', back:'#/', bell:false})}<div class="empty" style="margin-top:60px"><div class="em">🫥</div><b>모임을 찾을 수 없어요</b></div><button class="btn s" onclick="goTo('#/')">홈으로</button></div>`; }
