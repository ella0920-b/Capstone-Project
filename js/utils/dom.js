/* =========================================================
 * dom.js — 화면 그리기에 쓰는 작은 도우미
 *   qs(선택자)      : document.querySelector 줄임말
 *   escapeHtml(글)  : 사용자가 입력한 글을 HTML에 넣기 전에 안전하게 바꿈 (XSS 방지)
 *   formatWon(숫자) : 12000 → '12,000'
 *   copyText / shareText : 클립보드 복사, 공유 시트(없으면 복사)
 * ========================================================= */
const qs = s => document.querySelector(s);
const escapeHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const formatWon = n => (Math.round(n)||0).toLocaleString('ko-KR');

async function copyText(t){
  try{ await navigator.clipboard.writeText(t); return true; }
  catch(e){ const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); let ok=false; try{ok=document.execCommand('copy')}catch(_){} ta.remove(); return ok; }
}
async function shareText(title, text, url){
  if(navigator.share){ try{ await navigator.share({title, text, url}); return; }catch(e){ if(e.name==='AbortError') return; } }
  const ok = await copyText(url ? `${text}\n${url}` : text);
  showToast(ok ? '공유할 내용을 복사했어요. 원하는 곳에 붙여넣어 주세요.' : '복사에 실패했어요.');
}

