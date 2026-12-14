/* chatTools.js — 채팅 첨부: 사진 보내기 · 투표 · 미니게임(사다리타기, 룰렛)
 *  메시지 모양: {id, who, t, type:'image'|'poll'|'game', ...}  (글자 메시지는 type 없이 text)
 *  - 사진: 작게 줄인 JPEG 데이터 주소(img)로 보내요
 *  - 투표: 내용은 m.polls[메시지id] 에 두고 {q, opts, multi, votes:{사람:[고른 번호]}} — 표만 따로 고쳐서 동시에 투표해도 안 덮어써요
 *  - 게임: 만든 사람이 결과를 정해서 메시지에 담아요 → 모두에게 같은 결과가 보여요
 * ========================================================= */
const CHAT_LIMIT = 880*1024;                       // 모임 문서 1MB 한도를 넘지 않게 채팅 크기 제한
const chatSize = m => JSON.stringify(m.chat||[]).length + JSON.stringify(m.polls||{}).length;
const LAD_COLORS = ['#e5645b','#3f8fe0','#2fb585','#e0a21f','#9b6ee0','#e0668f','#3fb6c9','#7a8a2a'];

/* 알림 배너·미리보기용 한 줄 설명 */
function chatPreview(c){
  if(c.type==='image') return '📷 사진을 보냈어요';
  if(c.type==='poll') return '📊 투표가 올라왔어요';
  if(c.type==='game') return c.kind==='ladder' ? '🪜 사다리타기가 시작됐어요' : '🎡 룰렛이 돌아갔어요';
  return c.text || '';
}
function pushChat(id, msg){
  const m = findMeeting(id); if(!m) return null;
  Object.assign(msg, {who:'me', t:Date.now(), id:msg.id||makeId()}); m.chat.push(msg); save();
  if(!refreshChatMsgs(id)) rerender(); scrollChat(); return msg;
}
const curChatId = () => parseRoute().id;

/* ---------- + 메뉴 ---------- */
function openAttach(id){
  openModal(`<h3>보내기</h3><div class="attgrid">
   <label class="attbtn"><span class="ai1">🖼️</span>사진<input type="file" accept="image/*" hidden onchange="sendChatPhoto('${id}',this)"></label>
   <button class="attbtn" onclick="openPoll('${id}')"><span class="ai1">📊</span>투표</button>
   <button class="attbtn" onclick="openLadder('${id}')"><span class="ai1">🪜</span>사다리타기</button>
   <button class="attbtn" onclick="openRoulette('${id}')"><span class="ai1">🎡</span>룰렛</button></div>
   <button class="btn o" style="margin-top:14px" onclick="closeModal()">닫기</button>`);
}

/* ---------- 사진 ---------- */
async function sendChatPhoto(id, inp){
  const f = inp.files && inp.files[0]; if(!f) return; closeModal();
  const m = findMeeting(id); if(!m) return;
  try{
    const img = await resizeImage(f, 520, .68);
    if(chatSize(m) + img.length > CHAT_LIMIT) return showToast('채팅방 사진 용량이 가득 찼어요. 오래된 사진은 보낼 수 없어요.');
    pushChat(id, {type:'image', img});
  }catch(e){ showToast('사진을 불러오지 못했어요. 다른 사진을 선택해주세요.'); }
}
/* 복사한 이미지 붙여넣기(Ctrl+V / 길게 눌러 붙여넣기) · 끌어다 놓기 → 미리보기 확인 후 전송 */
function pickClipboardImage(dt){
  if(!dt) return null;
  for(const it of (dt.items||[])) if(it.kind==='file' && it.type.startsWith('image/')) return it.getAsFile();
  for(const f of (dt.files||[])) if(f.type.startsWith('image/')) return f;
  return null;
}
async function confirmChatImage(file){
  const {name, id} = parseRoute(); if(name!=='chat' || !findMeeting(id) || qs('#modal .sheet')) return;
  let img; try{ img = await resizeImage(file, 520, .68); }catch(e){ return showToast('이미지를 불러오지 못했어요.'); }
  uiState.pasteImg = img;
  openModal(`<h3>이 사진을 보낼까요?</h3><img src="${img}" alt="" style="width:100%;max-height:50vh;object-fit:contain;border-radius:14px;background:#f2f6f4;display:block;margin-top:8px">
   <div class="btns2" style="margin-top:14px"><button class="btn o" onclick="uiState.pasteImg=null;closeModal()">취소</button><button class="btn p" onclick="sendPastedImage('${id}')">보내기</button></div>`);
}
function sendPastedImage(id){
  const img = uiState.pasteImg, m = findMeeting(id); uiState.pasteImg = null; closeModal(); if(!img || !m) return;
  if(chatSize(m) + img.length > CHAT_LIMIT) return showToast('채팅방 사진 용량이 가득 찼어요. 오래된 사진은 보낼 수 없어요.');
  pushChat(id, {type:'image', img});
}
document.addEventListener('paste', e=>{ const f = pickClipboardImage(e.clipboardData); if(!f || parseRoute().name!=='chat') return; e.preventDefault(); confirmChatImage(f); });
document.addEventListener('dragover', e=>{ if(parseRoute().name==='chat' && [...(e.dataTransfer&&e.dataTransfer.types||[])].includes('Files')) e.preventDefault(); });
document.addEventListener('drop', e=>{ const f = parseRoute().name==='chat' && pickClipboardImage(e.dataTransfer); if(!f) return; e.preventDefault(); confirmChatImage(f); });
function viewChatImage(id, cid){
  const m = findMeeting(id), c = m && m.chat.find(x=>x.id===cid); if(!c) return;
  openModal(`<img src="${c.img}" alt="" style="width:100%;border-radius:14px;display:block"><button class="btn o" style="margin-top:12px" onclick="closeModal()">닫기</button>`);
}

/* ---------- 투표 ---------- */
function openPoll(id){
  openModal(`<h3>투표 만들기</h3>
  <div class="field"><label>질문</label><input class="inp" id="pq" maxlength="60" placeholder="예) 점심 뭐 먹을까요?"></div>
  <div class="field"><label>항목 <span class="opt">(2~6개)</span></label><div id="pOpts">${[1,2].map(i=>`<input class="inp po" maxlength="30" placeholder="항목 ${i}" style="margin-bottom:8px">`).join('')}</div>
   <button class="linkbtn" type="button" onclick="addPollOpt()">+ 항목 추가</button></div>
  <label class="chk"><input type="checkbox" id="pMulti"> 복수 선택 허용</label>
  <div class="btns2" style="margin-top:14px"><button class="btn o" onclick="closeModal()">취소</button><button class="btn p" onclick="createPoll('${id}')">올리기</button></div>`);
}
function addPollOpt(){ const box = qs('#pOpts'); if(box.children.length>=6) return showToast('항목은 최대 6개예요.');
  const i = document.createElement('input'); i.className = 'inp po'; i.maxLength = 30; i.placeholder = '항목 '+(box.children.length+1); i.style.marginBottom = '8px'; box.appendChild(i); i.focus(); }
function createPoll(id){
  const q = qs('#pq').value.trim(), opts = [...document.querySelectorAll('#pOpts .po')].map(i=>i.value.trim()).filter(Boolean);
  if(!q) return showToast('질문을 입력해주세요.'); if(opts.length<2) return showToast('항목을 2개 이상 입력해주세요.');
  const m = findMeeting(id), pid = makeId(); m.polls = m.polls || {}; m.polls[pid] = {q, opts, multi:qs('#pMulti').checked, votes:{}};
  closeModal(); pushChat(id, {id:pid, type:'poll'});
}
function votePoll(id, pid, i){
  const m = findMeeting(id), p = m && m.polls && m.polls[pid]; if(!p) return;
  const cur = (p.votes.me||[]).slice(), at = cur.indexOf(i);
  p.votes.me = p.multi ? (at<0 ? [...cur, i].sort((a,b)=>a-b) : cur.filter(x=>x!==i)) : (at<0 ? [i] : []);
  save(); refreshChatMsgs(id);
}
function pollHtml(m, c){
  const p = m.polls && m.polls[c.id]; if(!p) return `<div class="cardbub"><div class="tiny">삭제된 투표예요</div></div>`;
  const voters = Object.entries(p.votes||{}).filter(([,v])=>v&&v.length), n = voters.length, mine = (p.votes||{}).me || [];
  return `<div class="cardbub"><div class="ck">📊 투표${p.multi?' · 복수 선택':''}</div><b class="cq">${escapeHtml(p.q)}</b>
   ${p.opts.map((t,i)=>{ const cnt = voters.filter(([,v])=>v.includes(i)).length, pct = n ? Math.round(cnt/n*100) : 0, on = mine.includes(i);
     return `<button class="popt ${on?'on':''}" onclick="votePoll('${m.id}','${c.id}',${i})"><span class="pbar" style="width:${pct}%"></span><span class="ptx">${on?'✓ ':''}${escapeHtml(t)}</span><span class="pn">${cnt}표</span></button>`; }).join('')}
   <div class="tiny" style="margin-top:6px">${n?`${n}명 참여 · ${voters.map(([k])=>escapeHtml(personName(k))).join(', ')}`:'아직 아무도 투표하지 않았어요'}</div></div>`;
}

/* ---------- 룰렛 ---------- */
function openRoulette(id){
  openModal(`<h3>룰렛 만들기</h3><p class="muted" style="font-size:12.5px;margin-bottom:12px">항목을 입력하면 돌려서 하나를 뽑아요 (2~8개)</p>
  <div id="rOpts">${['짜장면','짬뽕'].map(t=>`<input class="inp ro" maxlength="14" placeholder="예) ${t}" style="margin-bottom:8px">`).join('')}</div>
  <button class="linkbtn" type="button" onclick="addRouOpt()">+ 항목 추가</button>
  <div class="btns2" style="margin-top:14px"><button class="btn o" onclick="closeModal()">취소</button><button class="btn p" onclick="createRoulette('${id}')">돌리기</button></div>`);
}
function addRouOpt(){ const box = qs('#rOpts'); if(box.children.length>=8) return showToast('항목은 최대 8개예요.');
  const i = document.createElement('input'); i.className = 'inp ro'; i.maxLength = 14; i.placeholder = '항목 '+(box.children.length+1); i.style.marginBottom = '8px'; box.appendChild(i); i.focus(); }
function createRoulette(id){
  const opts = [...document.querySelectorAll('#rOpts .ro')].map(i=>i.value.trim()).filter(Boolean);
  if(opts.length<2) return showToast('항목을 2개 이상 입력해주세요.');
  const result = Math.floor(Math.random()*opts.length); closeModal();
  const msg = pushChat(id, {type:'game', kind:'roulette', opts, result}); if(msg) setTimeout(()=>playRoulette(msg.id), 120);
}
const rouCenter = (n,i) => (i+.5)*360/n;
function rouHtml(c){
  const n = c.opts.length, R = 92, cols = ['#9fe0cb','#ffd59e','#b8d8ff','#d3c2ff','#bfe8a8','#ffc6d6','#fff0a6','#ffb8a8'];
  const pt = (a,r) => [r*Math.sin(a*Math.PI/180), -r*Math.cos(a*Math.PI/180)];
  const slices = c.opts.map((t,i)=>{ const a0 = i*360/n, a1 = (i+1)*360/n, [x0,y0] = pt(a0,R), [x1,y1] = pt(a1,R), [tx,ty] = pt((a0+a1)/2, R*.62);
    return `<path d="M0 0L${x0.toFixed(1)} ${y0.toFixed(1)}A${R} ${R} 0 ${a1-a0>180?1:0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}Z" fill="${cols[i%cols.length]}" stroke="#fff" stroke-width="2"/>
      <text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" font-size="${n>6?10:12}" font-weight="700" fill="#27403a" text-anchor="middle" dominant-baseline="middle" transform="rotate(${((a0+a1)/2).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)})">${escapeHtml(t.length>6?t.slice(0,6)+'…':t)}</text>`; }).join('');
  return `<div class="cardbub rou"><div class="ck">🎡 룰렛</div>
   <div class="rwrap"><svg viewBox="-100 -100 200 200" width="190" height="190"><g id="rw-${c.id}" style="transform:rotate(${-rouCenter(n,c.result)}deg);transform-origin:0 0">${slices}</g>
    <polygon points="-8,-100 8,-100 0,-84" fill="#e5645b" stroke="#fff" stroke-width="2"/><circle r="7" fill="#fff" stroke="#cfe3dc"/></svg></div>
   <div class="rres" id="rr-${c.id}">🎯 결과: <b>${escapeHtml(c.opts[c.result])}</b></div>
   <button class="linkbtn" type="button" onclick="playRoulette('${c.id}')">다시 돌려보기</button></div>`;
}
function playRoulette(cid){
  const m = findMeeting(curChatId()), c = m && m.chat.find(x=>x.id===cid), g = document.getElementById('rw-'+cid), r = document.getElementById('rr-'+cid); if(!c || !g) return;
  if(r) r.style.opacity = 0;
  g.style.transition = 'none'; g.style.transform = 'rotate(0deg)'; void g.getBoundingClientRect();
  g.style.transition = 'transform 4s cubic-bezier(.12,.7,.15,1)'; g.style.transform = `rotate(${360*5 - rouCenter(c.opts.length, c.result)}deg)`;
  setTimeout(()=>{ if(r) r.style.opacity = 1; }, 4100);
}

/* ---------- 사다리타기 ---------- */
function openLadder(id){ const m = findMeeting(id); uiState.lad = {id, sel:m.members.slice(0,8), res:[]}; renderLadderModal(); }
function readLadRes(){ uiState.lad.res = [...document.querySelectorAll('#lRes .lr')].map(i=>i.value); }
function renderLadderModal(){
  const L = uiState.lad, m = findMeeting(L.id), n = L.sel.length;
  openModal(`<h3>사다리타기</h3><p class="muted" style="font-size:12.5px;margin-bottom:10px">참가자를 고르고 결과를 적어요 (2~8명). 사다리는 자동으로 만들어져요.</p>
  <div class="lchips">${m.members.map(k=>`<button type="button" class="chip ${L.sel.includes(k)?'on':''}" onclick="toggleLadPlayer('${k}')">${escapeHtml(personName(k))}</button>`).join('')}</div>
  <div style="margin:12px 0 6px;font-weight:700;font-size:13.5px">결과 <span class="opt" style="font-weight:500;color:var(--sub)">(${n}개, 비우면 '통과')</span></div>
  <div id="lRes">${L.sel.map((k,i)=>`<input class="inp lr" maxlength="12" placeholder="${i===0?'예) 커피 쏘기':'결과 '+(i+1)}" value="${escapeHtml(L.res[i]||'')}" style="margin-bottom:8px">`).join('')}</div>
  <div class="btns2" style="margin-top:12px"><button class="btn o" onclick="closeModal()">취소</button><button class="btn p" onclick="createLadder()">시작</button></div>`);
}
function toggleLadPlayer(k){ readLadRes(); const L = uiState.lad, i = L.sel.indexOf(k);
  if(i>=0) L.sel.splice(i,1); else { if(L.sel.length>=8) return showToast('최대 8명까지예요.'); L.sel.push(k); }
  L.sel.sort((a,b)=>findMeeting(L.id).members.indexOf(a)-findMeeting(L.id).members.indexOf(b)); renderLadderModal(); }
function createLadder(){
  readLadRes(); const L = uiState.lad, n = L.sel.length; if(n<2) return showToast('참가자를 2명 이상 골라주세요.');
  const results = L.sel.map((_,i)=>(L.res[i]||'').trim()||'통과'), rows = Math.max(9, n*3), rungs = [];
  for(let r=0;r<rows;r++) for(let c=0;c<n-1;c++) if(Math.random()<.42 && !rungs.includes((r)+':'+(c-1))) rungs.push(r+':'+c);
  for(let c=0;c<n-1;c++) if(!rungs.some(s=>+s.split(':')[1]===c)){   // 모든 칸 사이에 가로줄이 하나는 있게 (옆 칸과 같은 줄에 겹치지 않도록)
    for(let k=0;k<40;k++){ const r = Math.floor(Math.random()*rows); if(!rungs.includes(r+':'+(c-1)) && !rungs.includes(r+':'+(c+1))){ rungs.push(r+':'+c); break; } } }
  const m = findMeeting(L.id); closeModal();
  pushChat(L.id, {type:'game', kind:'ladder', players:L.sel.map(personName), results, rungs, rows});
}
function ladderPath(c, start){        // → {pts:[[열,줄]...], end}
  const set = new Set(c.rungs); let col = start; const pts = [[col,0]];
  for(let r=0;r<c.rows;r++){ const y = r+.5; pts.push([col,y]); if(set.has(r+':'+col)) col++; else if(set.has(r+':'+(col-1))) col--; pts.push([col,y]); }
  pts.push([col,c.rows]); return {pts, end:col};
}
function ladderHtml(m, c){
  const n = c.players.length, W = n*40, H = c.rows*16+8, rv = (uiState.ladRev = uiState.ladRev||{})[c.id] || (uiState.ladRev[c.id] = {all:false, picked:[]});
  const shown = rv.all ? c.players.map((_,i)=>i) : rv.picked, anim = uiState.ladAnim===c.id;
  const X = x => ((x+.5)*40).toFixed(1), Y = y => (y*16+4).toFixed(1);
  const lines = Array.from({length:n},(_,i)=>`<line x1="${X(i)}" y1="${Y(0)}" x2="${X(i)}" y2="${Y(c.rows)}" stroke="#cfdcd7" stroke-width="3" stroke-linecap="round"/>`).join('')
    + c.rungs.map(s=>{ const [r,col] = s.split(':').map(Number); return `<line x1="${X(col)}" y1="${Y(r+.5)}" x2="${X(col+1)}" y2="${Y(r+.5)}" stroke="#cfdcd7" stroke-width="3" stroke-linecap="round"/>`; }).join('');
  const endOf = Array.from({length:n},(_,i)=>ladderPath(c,i).end), whoAt = {};
  shown.forEach(i=>{ whoAt[endOf[i]] = i; });
  const paths = shown.map(i=>`<polyline class="${anim?'lpath anim':'lpath'}" pathLength="1" points="${ladderPath(c,i).pts.map(([x,y])=>X(x)+','+Y(y)).join(' ')}" fill="none" stroke="${LAD_COLORS[i%8]}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`).join('');
  if(anim) setTimeout(()=>{ uiState.ladAnim = null; }, 50);
  return `<div class="cardbub lad"><div class="ck">🪜 사다리타기</div>
   <div class="lcols" style="grid-template-columns:repeat(${n},1fr)">${c.players.map((p,i)=>`<button class="lname ${shown.includes(i)?'on':''}" style="${shown.includes(i)?`background:${LAD_COLORS[i%8]};border-color:${LAD_COLORS[i%8]};color:#fff`:''}" onclick="revealLadder('${m.id}','${c.id}',${i})">${escapeHtml(p)}</button>`).join('')}</div>
   <svg viewBox="0 0 ${W} ${H}" width="100%" preserveAspectRatio="none" style="height:${Math.round(H*.62)+30}px;display:block">${lines}${paths}</svg>
   <div class="lcols" style="grid-template-columns:repeat(${n},1fr)">${c.results.map((t,j)=>{ const w = whoAt[j]; return w===undefined ? `<span class="lres">?</span>` : `<span class="lres on" style="background:${LAD_COLORS[w%8]}">${escapeHtml(t)}</span>`; }).join('')}</div>
   <div class="lbtns"><button class="linkbtn" type="button" onclick="revealLadder('${m.id}','${c.id}',-1)">${rv.all?'결과 가리기':'전체 결과 보기'}</button></div>
   <div class="tiny">이름을 누르면 그 사람의 결과가 보여요</div></div>`;
}
function revealLadder(mid, cid, i){
  const rv = (uiState.ladRev = uiState.ladRev||{})[cid] || (uiState.ladRev[cid] = {all:false, picked:[]});
  if(i<0){ rv.all = !rv.all; if(!rv.all) rv.picked = []; } else { const at = rv.picked.indexOf(i); at<0 ? rv.picked.push(i) : rv.picked.splice(at,1); }
  uiState.ladAnim = cid; refreshChatMsgs(mid);
}

/* ---------- 메시지 말풍선 ---------- */
function chatBubble(m, c){
  if(c.type==='image') return `<div class="cardbub imgb"><img src="${c.img}" alt="사진" onclick="viewChatImage('${m.id}','${c.id}')"></div>`;
  if(c.type==='poll') return pollHtml(m, c);
  if(c.type==='game') return c.kind==='ladder' ? ladderHtml(m, c) : rouHtml(c);
  return `<div class="bub" style="text-align:left">${escapeHtml(c.text)}</div>`;
}
