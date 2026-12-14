/* scrollRow.js — 가로로 넘기는 줄(날짜/시간 칩): < > 버튼, 마우스 휠, 드래그, 터치 */
function updateScrollArrows(el){ const w = el.parentElement; if(!w) return; const l = w.querySelector('.hsb.l'), r = w.querySelector('.hsb.r');
  l && l.classList.toggle('off', el.scrollLeft<=2); r && r.classList.toggle('off', el.scrollLeft >= el.scrollWidth-el.clientWidth-2); }
function scrollRowBy(btn, dir){ const el = btn.parentElement.querySelector('.hs'); el.scrollBy({left: dir*el.clientWidth*0.8, behavior:'smooth'}); }
function initScrollRows(){ document.querySelectorAll('.hs:not([data-i])').forEach(el=>{ el.dataset.i = 1;
  if(el.id==='dchips' && uiState._dsl!=null){ el.scrollLeft = uiState._dsl; uiState._dsl = null; }
  else { const on = el.querySelector('.on'); if(on) el.scrollLeft = on.offsetLeft - el.clientWidth/2 + on.offsetWidth/2; }
  updateScrollArrows(el); }); }
new MutationObserver(initScrollRows).observe(document.getElementById('app'), {childList:true, subtree:true});
window.addEventListener('resize', ()=>document.querySelectorAll('.hs').forEach(updateScrollArrows));
document.addEventListener('scroll', e=>{ if(e.target.classList && e.target.classList.contains('hs')) updateScrollArrows(e.target); }, true);
document.addEventListener('wheel', e=>{ const el = e.target.closest && e.target.closest('.hs'); if(!el || Math.abs(e.deltaX)>Math.abs(e.deltaY)) return;
  const max = el.scrollWidth-el.clientWidth; if(max<=0) return; const nx = Math.max(0, Math.min(max, el.scrollLeft+e.deltaY));
  if(nx!==el.scrollLeft){ el.scrollLeft = nx; e.preventDefault(); } }, {passive:false});
let scrollDragState = null;
document.addEventListener('pointerdown', e=>{ if(e.pointerType!=='mouse') return; const el = e.target.closest && e.target.closest('.hs'); if(!el) return; scrollDragState = {el, x:e.clientX, sl:el.scrollLeft, moved:false}; });
document.addEventListener('pointermove', e=>{ if(!scrollDragState) return; const dx = e.clientX-scrollDragState.x; if(!scrollDragState.moved && Math.abs(dx)>5){ scrollDragState.moved = true; scrollDragState.el.classList.add('dragging'); } if(scrollDragState.moved) scrollDragState.el.scrollLeft = scrollDragState.sl-dx; });
document.addEventListener('pointerup', ()=>{ if(scrollDragState && scrollDragState.moved){ const el = scrollDragState.el; setTimeout(()=>el.classList.remove('dragging'),0); } scrollDragState = null; });
document.addEventListener('click', e=>{ if(e.target.closest && e.target.closest('.hs.dragging')){ e.stopPropagation(); e.preventDefault(); } }, true);
