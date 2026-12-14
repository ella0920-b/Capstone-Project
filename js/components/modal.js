/* modal.js — 아래에서 올라오는 모달(삭제 확인 등). 화면 높이를 넘으면 안에서 스크롤돼요. */
function openModal(html){ qs('#modal').innerHTML = `<div class="modal" onclick="if(event.target===this)closeModal()"><div class="sheet">${html}</div></div>`; }
function closeModal(){ qs('#modal').innerHTML = ''; }
