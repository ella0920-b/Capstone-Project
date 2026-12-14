/* header.js — 로고, 화면 위쪽 헤더(뒤로가기·알림 벨·설정) */
const LOGO = 'assets/logo.webp';
const logoMark = (n=26) => `<img src="${LOGO}" alt="" width="${n}" height="${n}" style="border-radius:23%;flex:none;display:block">`;
const logoBig = `<img src="${LOGO}" alt="MEETPICK" width="96" height="96" style="border-radius:23%;display:block;box-shadow:0 10px 26px rgba(69,201,167,.28)">`;
const hasUnreadNotice = () => state.notices.some(n=>!n.read);
function pageHeader({title='', back=null, bell=true, gear=false, center=false}={}){
  const right = gear ? `<button class="ib" onclick="goTo('#/account')" aria-label="설정">${icon('gear',22)}</button>` :
    bell ? `<button class="ib" onclick="goTo('#/notices')" aria-label="알림">${icon('bell',22)}${hasUnreadNotice()?'<span class="dot"></span>':''}</button>` : '<div class="ib sp"></div>';
  const plain = String(title).replace(/<[^>]*>/g,'').trim();
  const showTitle = plain && plain!=='MEETPICK';
  const sub = (back || showTitle) ? `<div class="pt${center?' c':''}">${back ? `<button class="ib" onclick="goTo('${back}')" aria-label="뒤로">${icon('back',22)}</button>` : ''}${showTitle ? `<span>${plain}</span>` : ''}${center ? '<div class="ib sp"></div>' : ''}</div>` : '';
  return `<div class="hd">
    <div class="logo" onclick="goTo('#/')" style="flex:1;display:flex;align-items:center;justify-content:flex-start;gap:7px;cursor:pointer">${logoMark(28)}<span><b>MEET</b>PICK</span></div>
    ${right}
  </div>${sub}`;
}
