/* viewMode.js — 화면 보기 전환: 기본은 모바일, 넓은 화면(768px~)에서는 오른쪽 위 토글로 '웹' 보기 선택 */
(function(){
  const KEY = 'meetpick_view';
  const get = () => { try{ return localStorage.getItem(KEY)==='web' ? 'web' : 'mobile'; }catch(e){ return 'mobile'; } };
  window.setViewMode = function(v){
    try{ localStorage.setItem(KEY, v); }catch(e){}
    document.body.classList.toggle('web', v==='web');
    document.querySelectorAll('#viewToggle button').forEach(b=>b.classList.toggle('on', b.dataset.v===v));
  };
  const box = document.createElement('div'); box.className = 'viewtoggle'; box.id = 'viewToggle';
  box.innerHTML = '<button data-v="mobile" onclick="setViewMode(\'mobile\')">모바일</button><button data-v="web" onclick="setViewMode(\'web\')">웹</button>';
  document.body.appendChild(box);
  setViewMode(get());
})();
