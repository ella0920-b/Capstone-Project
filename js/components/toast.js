/* toast.js — 화면 아래에 잠깐 뜨는 알림(저장 성공·오류 안내 등) */
function showToast(msg){ const t = qs('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(()=>t.classList.remove('on'), 2200); }

/* 다른 화면에 있을 때 채팅이 오면 위쪽에 잠깐 떠요. 누르면 그 모임 채팅방으로 이동 */
function showChatBanner(m, who, text){
  let b = document.getElementById('chatBanner');
  if(!b){ b = document.createElement('div'); b.id = 'chatBanner'; b.className = 'chatbanner'; document.body.appendChild(b); }
  b.innerHTML = `<button type="button" onclick="goTo('#/chat/${m.id}');hideChatBanner()">${avatar(who,36,true)}<span class="cbtxt"><b>${escapeHtml(m.name)} · ${escapeHtml(personName(who))}</b><span>${escapeHtml(String(text).slice(0,60))}</span></span></button>`;
  b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
  clearTimeout(b._h); b._h = setTimeout(hideChatBanner, 4000);
}
function hideChatBanner(){ const b = document.getElementById('chatBanner'); if(b) b.classList.remove('on'); }
