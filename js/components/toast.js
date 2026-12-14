/* toast.js — 화면 아래에 잠깐 뜨는 알림(저장 성공·오류 안내 등) */
function showToast(msg){ const t = qs('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(()=>t.classList.remove('on'), 2200); }
