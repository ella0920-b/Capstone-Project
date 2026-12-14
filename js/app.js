/* =========================================================
 * app.js — 앱 시작점. 모든 스크립트가 로드된 뒤 마지막에 실행돼요.
 *   서버 저장 모드(CLOUD): 로그인 상태를 확인한 뒤 첫 화면을 그려요.
 *   로컬 모드: 1) 체험 계정 준비  2) 로그인 정보 불러오기  3) 주소 변경 감시 + 첫 화면 그리기
 * ========================================================= */
if(window.CLOUD){
  document.getElementById('app').innerHTML = '<div class="login"><div class="center"><div class="blob">'+logoBig+'</div><p class="desc" style="margin-top:18px">불러오는 중…</p></div></div>';
  window.addEventListener('hashchange', renderPage);
  window.cloudReady.then(renderPage);
}else{
  ensureDemoAccount();
  loadStateForCurrentUser();
  window.addEventListener('hashchange', renderPage);
  renderPage();
}
