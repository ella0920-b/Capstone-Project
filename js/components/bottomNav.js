/* bottomNav.js — 모바일 하단 탭(홈 / 내 모임 / MY). PC에서는 CSS로 숨기고 사이드바를 써요. */
function bottomNav(active){
  const b = (k,ic,l,h) => `<button class="${active===k?'on':''}" onclick="goTo('${h}')">${icon(ic,23)}${l}</button>`;
  return `<nav class="nav">${b('home','home','홈','#/')}${b('meet','users','내 모임','#/meetings')}${b('my','user','MY','#/my')}</nav>`;
}
