/* settlement.js — 정산: 지출 등록/수정/삭제, 결제자·부담자 선택, 개인별 결과 */
/* 15. 정산 메인 */
function settleStep(m){ if(m.settled) return 4; if(m._viewed) return 3; if(m.expenses.length) return 2; return 0; }
screens.settle = id => { const m = findMeeting(id); if(!m) return notFound();
  const total = m.expenses.reduce((a,e)=>a+e.amount,0), st = settleStep(m);
  return `<div class="screen">${pageHeader({logo:true})}
  <div class="sublnk"><button onclick="goTo('#/meeting/${m.id}')">${icon('arrowL',19)}</button>정산</div>
  ${meetingHeader(m)}
  <div class="card tint"><div class="total"><div><div class="row muted" style="font-size:13px;gap:6px">${icon('wallet',17,'color:var(--mint)')} 전체 지출 금액</div><b>${formatWon(total)}<small>원</small></b></div>
   <div style="font-size:46px">💰</div></div></div>
  <div class="card"><div class="sec">${icon('file',17,'color:var(--mint)')} 지출 내역 ${m.expenses.length?`<button class="more" onclick="goTo('#/expenses/${m.id}')">전체보기 ${icon('chev',14)}</button>`:''}</div>
   ${m.expenses.length? m.expenses.map(e=>`<div class="listitem"><span class="rnd">${e.round}차</span><div style="flex:1"><b style="font-size:13.5px">${escapeHtml(e.store)}</b><div class="tiny">${escapeHtml(personName(e.payer))} 결제 · ${e.participants.length}명 부담</div></div><b>${formatWon(e.amount)}원</b></div>`).join('')
    : `<div class="empty"><div class="em">🧾</div><b style="font-size:13.5px">아직 등록된 지출 내역이 없어요!</b><div class="tiny" style="margin-top:4px">지출을 등록하고 정산을 시작해보세요 :)</div></div>`}</div>
  <div class="card"><div class="sec">${icon('checkC',17,'color:var(--mint)')} 정산 진행 상태</div>
   <div class="pstep">${['지출 등록','참여자 확인','정산 계산','정산 완료'].map((t,i)=>`<div class="step ${i<st?'done':i===st?'cur':''}" style="width:70px"><i style="${i===st?'animation:none;border-top-color:var(--mint)':''}"></i>${t}</div>`).join('')}</div></div>
  <div class="btns2"><button class="btn o" onclick="newExpense('${m.id}')">${icon('edit',17,'color:var(--mint)')} 지출 등록</button>
   <button class="btn p" ${m.expenses.length?'':'disabled'} onclick="goTo('#/expenses/${m.id}')">${icon('list',17)} 정산 결과 보기</button></div>
  </div>${bottomNav('meet')}`;
};

/* 16. 지출 등록 */
let expenseDraft = null;
function makeDraft(id){ const m = findMeeting(id);
  expenseDraft = {mid:id, id:null, round: m.expenses.length? Math.min(Math.max(...m.expenses.map(e=>e.round))+1, 9):1, store:'', items:'', amount:'', payer:'me', participants:[...m.members], receipt:null};
}
function newExpense(id){ makeDraft(id); goTo('#/expense/'+id); }
function editExpense(id, eid){ const e = findMeeting(id).expenses.find(x=>x.id===eid); expenseDraft = {mid:id, ...JSON.parse(JSON.stringify(e))}; goTo('#/expense/'+id); }
screens.expense = id => { const m = findMeeting(id); if(!m) return notFound();
  if(!expenseDraft || expenseDraft.mid!==id) makeDraft(id);
  const maxR = Math.max(2, ...m.expenses.map(e=>e.round), expenseDraft.round);
  return `<div class="screen">${pageHeader({logo:true})}
  <div class="sublnk"><button onclick="goTo('#/settle/${m.id}')">${icon('arrowL',19)}</button>${expenseDraft.id?'지출 수정':'지출 등록'}</div>
  ${meetingHeader(m)}
  <div class="card"><div class="sec" style="font-size:14px">${icon('camera',17,'color:var(--mint)')} 영수증 사진${expenseDraft.receipt?`<label class="more" style="cursor:pointer">${icon('refresh',13)} 다시 찍기<input type="file" accept="image/*" capture="environment" hidden onchange="onReceipt(this)"></label>`:''}</div>
   ${expenseDraft.receipt?`<div class="receipt"><img src="${expenseDraft.receipt}" alt="영수증"><div><div class="row" style="gap:5px;color:var(--mint-d);font-weight:700;font-size:13px">${icon('checkC',16)} 영수증이 등록되었어요</div><p class="tiny" style="margin-top:6px;line-height:1.5">${expenseDraft.ocr==='run'?'<span class="spin"></span> 영수증 글자를 읽는 중이에요… (처음엔 조금 걸려요)':expenseDraft.ocr==='done'?'글자를 읽어 사용처·항목·금액을 채웠어요.<br>틀린 곳은 직접 고쳐주세요.':expenseDraft.ocr==='fail'?'글자를 읽지 못했어요. 아래 항목을 직접 입력해주세요.':'아래 항목과 금액을 확인해주세요.'}</p>${expenseDraft.ocrText!=null&&expenseDraft.ocr!=='run'?`<details class="tiny" style="margin-top:4px"><summary>읽은 글자 보기</summary><pre style="white-space:pre-wrap;max-height:120px;overflow:auto;font:inherit">${escapeHtml(expenseDraft.ocrText||'(없음)')}</pre></details>`:''}
     <button class="mini del" style="margin-top:8px" onclick="expenseDraft.receipt=null;rerender()">${icon('trash',12)} 사진 삭제</button></div></div>`
   :`<label class="uploader">${icon('camera',30,'color:var(--mint)')}<div style="font-size:13px;margin-top:6px;font-weight:600">영수증 사진을 등록해주세요</div><div class="tiny">(사진을 선택하거나 촬영할 수 있어요)</div><input type="file" accept="image/*" capture="environment" hidden onchange="onReceipt(this)"></label>`}</div>
  ${expenseDraft.ocrDetail?receiptDetail(expenseDraft.ocrDetail):''}
  <div class="card"><div class="field" style="margin-bottom:12px"><label>사용처</label><input class="inp" id="exStore" maxlength="30" value="${escapeHtml(expenseDraft.store)}" placeholder="예) 동대문엽기떡볶이 여의도점" oninput="expenseDraft.store=this.value"></div>
   <div class="field" style="margin-bottom:0"><label>지출 항목</label><input class="inp" id="exItems" maxlength="60" value="${escapeHtml(expenseDraft.items)}" placeholder="식사, 음료, 교통비 등 지출 항목을 입력해주세요" oninput="expenseDraft.items=this.value"></div></div>
  <div class="card"><div class="field" style="margin-bottom:0"><label>지출 금액</label><div style="position:relative"><input class="inp" id="exAmt" inputmode="numeric" style="text-align:right;padding-right:34px;font-weight:700;font-size:17px" value="${expenseDraft.amount?formatWon(expenseDraft.amount):''}" placeholder="금액을 입력해주세요" oninput="onAmt(this)"><span style="position:absolute;right:14px;top:15px;color:var(--sub)">원</span></div></div></div>
  <div class="card"><div class="sec" style="font-size:14px">${icon('cal',17,'color:var(--mint)')} 지출 차수 선택</div>
   <div class="chips">${Array.from({length:maxR},(_,i)=>i+1).map(r=>`<button class="tchip ${expenseDraft.round===r?'on':''}" style="min-width:64px" onclick="expenseDraft.round=${r};rerender()">${r}차</button>`).join('')}
   ${maxR<9?`<button class="tchip" onclick="expenseDraft.round=${maxR+1};rerender()">${icon('plus',15,'vertical-align:-3px')}</button>`:''}</div></div>
  <button class="btn p" onclick="toPayer('${m.id}')">다음 단계 ${icon('chev',17)}</button>
  </div>${bottomNav('meet')}`;
};
function receiptDetail(d){
  const won = n => formatWon(n)+'원';
  return `<div class="card rdet"><div class="sec" style="font-size:14px">${icon('receipt',17,'color:var(--mint)')} 영수증 인식 내용</div>
   <div class="kv"><span class="k">매장명</span><b>${escapeHtml(d.store)}</b></div>
   <div class="kv"><span class="k">방문일시</span><b>${escapeHtml(d.date)}</b></div>
   <div class="kv"><span class="k">인원수</span><b>${d.people}명</b></div>
   <div class="hr"></div><div class="tiny" style="margin-bottom:4px">주문 내역</div>
   ${d.orders.map((o,i)=>`<div class="ord"><span>${i+1}. ${escapeHtml(o.name)}</span><span class="tiny">${won(o.price)} × ${o.qty}</span><b>${won(o.price*o.qty)}</b></div>`).join('')}
   <div class="hr"></div>
   <div class="kv"><span class="k">공급가액</span><span>${won(d.supply)}</span></div>
   <div class="kv"><span class="k">부가세</span><span>${won(d.vat)}</span></div>
   <div class="kv"><span class="k"><b style="color:var(--ink)">총 결제 금액</b></span><b style="color:var(--mint-d);font-size:16px">${won(d.total)}</b></div>
   <div class="chip" style="width:100%;justify-content:center;margin-top:10px">1인당 ${won(d.total)} ÷ ${d.people}명 = <b style="margin-left:4px">${won(Math.round(d.total/d.people))}</b></div></div>`;
}
/* 스캔 화면: 영수증 사진을 화면 가득 띄우고 위아래로 훑는 빛줄기를 보여줘요 */
function showScan(src){ hideScan(); const d = document.createElement('div'); d.id = 'scanOv';
  d.innerHTML = `<div class="scan-box"><img src="${src}" alt="영수증"><i class="scan-line"></i><b class="c tl"></b><b class="c tr"></b><b class="c bl"></b><b class="c br"></b></div>
   <div class="scan-txt">영수증을 스캔하고 있어요<span class="dots"><i>.</i><i>.</i><i>.</i></span></div><div class="scan-sub">사용처 · 지출 항목 · 금액을 읽는 중</div>`;
  document.body.appendChild(d); }
function hideScan(){ const d = document.getElementById('scanOv'); if(d) d.remove(); }
function onAmt(el){ const n = +el.value.replace(/[^\d]/g,'') || 0; expenseDraft.amount = n; el.value = n?formatWon(n):''; }
function onReceipt(inp){
  const f = inp.files[0]; if(!f) return;
  const draft = expenseDraft;
  const r = new FileReader(); r.onload = () => { const img = new Image(); img.onload = () => {
    const shrink = max => { const sc = Math.min(1, max/Math.max(img.width,img.height)); const c = document.createElement('canvas'); c.width = img.width*sc; c.height = img.height*sc;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height); return c; };
    draft.receipt = shrink(600).toDataURL('image/jpeg',.72);           // 저장용(작게)
    const big = shrink(2200).toDataURL('image/jpeg',.92);             // 글자 인식용(크게)
    draft.ocr = 'run'; draft.ocrDetail = null; rerender(); showScan(big);
    const t0 = Date.now(), minWait = () => new Promise(r=>setTimeout(r, Math.max(0, 2500-(Date.now()-t0))));
    readReceipt(big, f.name).then(async res=>{
      await minWait(); hideScan();
      if(expenseDraft!==draft) return;
      if(res.store) draft.store = res.store;
      if(res.items) draft.items = res.items;
      if(res.amount) draft.amount = res.amount;
      draft.ocrText = res.text||''; draft.ocrDetail = res.detail||null;
      draft.ocr = (res.store||res.items||res.amount) ? 'done' : 'fail';
      showToast(draft.ocr==='done' ? '영수증에서 읽은 내용을 채웠어요. 확인해주세요!' : '영수증 글자를 찾지 못했어요. 직접 입력해주세요.');
      if(parseRoute().name==='expense') rerender();
    }).catch(async e=>{ await minWait(); hideScan(); if(expenseDraft!==draft) return; draft.ocr = 'fail'; draft.ocrText = '오류: '+(e&&e.message||e); console.error('OCR', e); showToast('글자 인식에 실패했어요. 인터넷 연결을 확인하거나 직접 입력해주세요.'); if(parseRoute().name==='expense') rerender(); });
  }; img.src = r.result; };
  r.readAsDataURL(f);
}
function toPayer(id){
  expenseDraft.store = qs('#exStore').value.trim(); expenseDraft.items = qs('#exItems').value.trim();
  if(!expenseDraft.store && !expenseDraft.items) return showToast('사용처 또는 지출 항목을 입력해주세요.');
  if(!expenseDraft.amount || expenseDraft.amount<=0) return showToast('지출 금액을 입력해주세요.');
  if(!expenseDraft.store) expenseDraft.store = expenseDraft.items;
  goTo('#/payer/'+id);
}

/* 17. 결제자 및 참여자 선택 */
screens.payer = id => { const m = findMeeting(id); if(!m) return notFound();
  if(!expenseDraft || expenseDraft.mid!==id) return screens.settle(id);
  const n = expenseDraft.participants.length, share = n?Math.floor(expenseDraft.amount/n):0;
  return `<div class="screen">${pageHeader({logo:true})}
  <div class="sublnk"><button onclick="goTo('#/expense/${m.id}')">${icon('arrowL',19)}</button>결제자 및 참여자 선택</div>
  <div class="card"><div class="receipt">${expenseDraft.receipt?`<img src="${expenseDraft.receipt}" alt="" style="width:72px;height:90px">`:`<div class="bigico" style="width:64px;height:64px;border-radius:16px;background:var(--mint-ll);box-shadow:none">${icon('receipt',30)}</div>`}
   <div style="flex:1"><div class="between"><b style="font-size:13.5px">${icon('file',15,'vertical-align:-3px;color:var(--mint)')} ${expenseDraft.round}차 지출 내역</b>${expenseDraft.receipt?'<span class="badge nodot">영수증 등록 완료</span>':''}</div>
   <div class="muted" style="font-size:12.5px;margin-top:5px">${escapeHtml(expenseDraft.store)}</div><div class="tiny">${escapeHtml(expenseDraft.items)}</div>
   <div class="between" style="margin-top:8px"><span class="tiny">총 지출 금액</span><b style="font-size:18px;color:var(--mint-d)">${formatWon(expenseDraft.amount)}원</b></div></div></div></div>
  <div class="card"><div class="sec" style="font-size:14px">${icon('user',17,'color:var(--mint)')} 결제자 선택 (1명)</div>
   ${m.members.map(k=>`<div class="opt ${expenseDraft.payer===k?'on':''}" onclick="expenseDraft.payer='${k}';rerender()">${avatar(k,30)}<span style="font-size:14px">${escapeHtml(personName(k))}</span><span class="rd"></span></div>`).join('')}</div>
  <div class="card"><div class="sec" style="font-size:14px">${icon('users',17,'color:var(--mint)')} 비용을 함께 부담할 사람을 선택해주세요.
   <button class="more" onclick="expenseDraft.participants=expenseDraft.participants.length===${m.members.length}?[]:[...findMeeting('${m.id}').members];rerender()">${n===m.members.length?'전체 해제':'전체 선택'}</button></div>
   ${m.members.map(k=>`<div class="opt ${expenseDraft.participants.includes(k)?'on':''}" onclick="togglePart('${k}')">${avatar(k,30)}<span style="font-size:14px">${escapeHtml(personName(k))}</span><span class="cb">${icon('check',14,'stroke-width:3')}</span></div>`).join('')}
   <div class="between" style="margin-top:8px;padding:0 4px"><span class="tiny">참여 인원</span><b style="color:var(--mint-d);font-size:13.5px">${n}명 선택</b></div></div>
  <div class="card tint"><div class="between"><b style="font-size:14px">${icon('calp',16,'vertical-align:-3px;color:var(--mint)')} 예상 개인 부담액</b><div style="text-align:right"><b style="font-size:22px;color:var(--mint-d)">${formatWon(share)}원</b><div class="tiny">(총 ${formatWon(expenseDraft.amount)}원 ÷ ${n}명)</div></div></div>
   <div class="hr"></div>
   <div class="between tiny" style="font-size:12.5px"><span>총 지출 금액</span><span>${formatWon(expenseDraft.amount)}원</span></div>
   <div class="between tiny" style="font-size:12.5px;margin-top:4px"><span>부담 참여자</span><span>${n}명</span></div>
   <div class="between tiny" style="font-size:12.5px;margin-top:4px"><span>1인당 부담액</span><span>${formatWon(share)}원${n&&expenseDraft.amount%n?` (+${expenseDraft.amount%n}원 단수 조정)`:''}</span></div></div>
  <button class="btn p" ${n?'':'disabled'} onclick="saveExpense('${m.id}')">${expenseDraft.id?'수정 완료':'등록 완료'} ${icon('chev',17)}</button>
  </div>${bottomNav('meet')}`;
};
function togglePart(k){ const i = expenseDraft.participants.indexOf(k); i<0 ? expenseDraft.participants.push(k) : expenseDraft.participants.splice(i,1); rerender(); }
function saveExpense(id){
  const m = findMeeting(id); const {mid, ...e} = expenseDraft; e.participants = m.members.filter(k=>e.participants.includes(k));
  if(e.id){ const i = m.expenses.findIndex(x=>x.id===e.id); m.expenses[i] = e; showToast('지출 내역이 수정되었어요.'); }
  else { e.id = makeId(); m.expenses.push(e); showToast('지출 내역이 등록되었어요!'); addNotice('settle', `「${m.name}」에 지출이 등록됐어요`, `${e.store} ${formatWon(e.amount)}원`, '#/expenses/'+m.id); }
  m.expenses.sort((a,b)=>a.round-b.round); m.settled = false; m._viewed = false; m._shared = false;
  expenseDraft = null; save(); goTo('#/expenses/'+id);
}

/* 18. 지출 내역 확인 */
screens.expenses = id => { const m = findMeeting(id); if(!m) return notFound();
  const total = m.expenses.reduce((a,e)=>a+e.amount,0), rounds = [...new Set(m.expenses.map(e=>e.round))].sort((a,b)=>a-b);
  return `<div class="screen">${pageHeader({logo:true})}
  <div class="sublnk"><button onclick="goTo('#/settle/${m.id}')">${icon('arrowL',19)}</button>지출 내역 확인</div>
  ${meetingHeader(m)}
  <div class="card tint"><div class="between"><b style="font-size:14px">전체 지출 금액</b><b style="font-size:22px;color:var(--mint-d)">${formatWon(total)}원</b></div>
   <div class="hr"></div><div class="btns2" style="font-size:12.5px"><div><span class="tiny">등록된 지출</span><div><b>${m.expenses.length}건</b></div></div><div style="border-left:1px solid #d5eee5;padding-left:12px"><span class="tiny">지출 차수</span><div><b>${rounds.map(r=>r+'차').join(' · ')||'-'}</b></div></div></div></div>
  ${m.expenses.length? m.expenses.map(e=>`<div class="card exp"><div class="between"><div class="row" style="gap:8px"><span class="rnd">${e.round}차</span><b style="font-size:14px">${escapeHtml(e.store)}</b></div><span class="badge nodot">${icon('checkC',12)} 등록 완료</span></div>
    <div class="amt">${formatWon(e.amount)}<small style="font-size:14px">원</small></div>
    <div class="kv"><span class="k">${icon('fork',14)} 지출 항목</span><span>${escapeHtml(e.items||'-')}</span></div>
    <div class="kv"><span class="k">${icon('user',14)} 결제자</span><span>${escapeHtml(personName(e.payer))}</span></div>
    <div class="kv"><span class="k">${icon('users',14)} 부담 참여자</span><span>${e.participants.map(k=>`<span class="minichip">${escapeHtml(personName(k))}</span>`).join('')}</span></div>
    ${e.receipt?`<div class="kv"><span class="k">${icon('receipt',14)} 영수증</span><img src="${e.receipt}" style="width:46px;height:56px;object-fit:cover;border-radius:6px;cursor:pointer" onclick="viewImg(this.src)"></div>`:''}
    <div class="row" style="justify-content:flex-end;gap:6px;margin-top:6px"><button class="mini" onclick="editExpense('${m.id}','${e.id}')">${icon('edit',12)} 수정</button><button class="mini del" onclick="delExpense('${m.id}','${e.id}')">${icon('trash',12)} 삭제</button></div></div>`).join('')
   : `<div class="card empty"><div class="em">🧾</div>등록된 지출이 없어요</div>`}
  <button class="btn o" onclick="newExpense('${m.id}')">${icon('plus',17,'color:var(--mint)')} 지출 추가 등록</button>
  <button class="btn p" ${m.expenses.length?'':'disabled'} onclick="goTo('#/result/${m.id}')">정산 결과 확인 ${icon('chev',17)}</button>
  </div>${bottomNav('meet')}`;
};
function viewImg(src){ openModal(`<img src="${src}" style="width:100%;max-height:70vh;object-fit:contain;border-radius:12px"><button class="btn o" style="margin-top:12px" onclick="closeModal()">닫기</button>`); }
function delExpense(id, eid){
  openModal(`<h3>지출 내역을 삭제할까요?</h3><p class="muted" style="margin-bottom:18px">삭제한 지출은 정산 계산에서 제외돼요.</p>
   <div class="btns2"><button class="btn o" onclick="closeModal()">취소</button><button class="btn d" onclick="doDel('${id}','${eid}')">삭제</button></div>`);
}
function doDel(id, eid){ const m = findMeeting(id); m.expenses = m.expenses.filter(e=>e.id!==eid); m.settled = false; m._viewed = false; save(); closeModal(); showToast('삭제되었어요.'); rerender(); }


screens.result = id => { const m = findMeeting(id); if(!m) return notFound();
  if(!m.expenses.length) return screens.settle(id);
  if(!m._viewed){ m._viewed = true; save(); }
  const {list, tx} = calculateSettlement(m), total = m.expenses.reduce((a,e)=>a+e.amount,0);
  return `<div class="screen">${pageHeader({logo:true})}
  <div class="sublnk"><button onclick="goTo('#/expenses/${m.id}')">${icon('arrowL',19)}</button>정산 결과</div>
  ${meetingHeader(m)}
  <div class="card tint stat3"><div><div class="tiny">전체 지출 금액</div><b style="font-size:21px;color:var(--mint-d)">${formatWon(total)}<small style="font-size:13px">원</small></b></div>
   <div><div class="tiny">등록된 지출</div><b style="font-size:18px">${m.expenses.length}<small style="font-size:12px">건</small></b></div>
   <div><div class="tiny">참여 인원</div><b style="font-size:18px">${list.length}<small style="font-size:12px">명</small></b></div></div>
  <div class="sec" style="margin:6px 2px 10px">${icon('users',18,'color:var(--mint)')} 개인별 정산 결과</div>
  <div class="card" style="padding:4px 14px">${list.map(r=>`<div class="person">${avatar(r.id,40)}<div style="flex:1;min-width:0"><div class="nmrow"><b style="font-size:14px">${escapeHtml(personName(r.id))}</b>${r.net<0&&(m.paidBy||{})[r.id]?'<span class="paidtag">✓ 송금 완료</span>':''}</div>
    <div class="tiny" style="margin-top:3px">부담 계산: ${r.parts.length?r.parts.map(formatWon).join('원 + ')+'원'+(r.parts.length>1?` = ${formatWon(r.owed)}원`:''):'0원'}</div>
    <div class="tiny">실제 결제: ${formatWon(r.paid)}원</div></div>
    <div style="text-align:right"><span class="recv ${r.net>0?'':r.net<0?'send':'zero'}">${r.net>0?'받을 금액':r.net<0?'보낼 금액':'정산 없음'}</span><div style="font-weight:800;font-size:16px;margin-top:5px;color:${r.net>0?'var(--mint-d)':r.net<0?'#4f6fae':'var(--sub)'}">${formatWon(Math.abs(r.net))}원</div></div></div>`).join('')}</div>
  ${(()=>{ const mine = tx.filter(t=>t.from==='me'), me = list.find(r=>r.id==='me'), recv = me && me.net>0 ? me.net : 0;
    const paid = m.paidBy||{}, mePaid = !!paid.me, owers = list.filter(r=>r.net<0), doneN = owers.filter(r=>paid[r.id]).length;
    const cb = mine.length ? `<button class="paidbtn ${mePaid||m.settled?'on':''}" ${m.settled?'disabled':''} onclick="togglePaid('${m.id}')" aria-pressed="${mePaid}"><span class="cb">${mePaid||m.settled?icon('check',13,'stroke-width:3.5'):''}</span>정산 완료</button>` : '';
    return `${m.settled?`<div class="card tint settled"><b>🎉 정산이 모두 완료되었어요!</b><div class="tiny" style="margin-top:3px">이 모임은 완료 상태로 바뀌었어요.</div></div>`:''}<div class="card"><div class="between" style="margin-bottom:2px"><div class="sec" style="font-size:14px;margin:0">${icon('send',16,'color:var(--mint)')} 송금 안내</div>${cb}</div>${owers.length&&!m.settled?`<div class="tiny" style="margin:2px 0 4px">송금 완료 ${doneN} / ${owers.length}명</div>`:''}`+
    (mine.length ? mine.map(t=>{ const P = PEOPLE[t.to]||{};
      return `<div class="between" style="padding:9px 0;font-size:14px"><span style="display:flex;align-items:center;gap:8px"><b>${escapeHtml(personName(t.to))}</b>님에게
        ${P.acct?`<button class="acct" onclick="copyAcct('${t.to}')" aria-label="${escapeHtml(personName(t.to))} 계좌번호 복사" title="${escapeHtml(P.bank||'')} ${escapeHtml(P.acct)}">${icon('bank',16)}</button>`:''}</span><b style="font-size:16px">${formatWon(t.v)}원</b></div>`; }).join('')
      : `<p class="muted" style="font-size:13.5px;padding:6px 0">${recv?`보낼 돈은 없어요. 대신 <b>${formatWon(recv)}원</b>을 받을 예정이에요.`:'보낼 돈이 없어요. 정산 완료!'}</p>`)+`</div>`; })()}
  <button class="btn p" onclick="shareSettle('${m.id}')">${icon('share',17)} 정산 내역 공유</button>
  ${!window.CLOUD && !m.settled && list.some(r=>r.net<0 && r.id!=='me' && !(m.paidBy||{})[r.id]) ? `<button class="demo" onclick="demoPaidOthers('${m.id}')">시연용: 다른 참여자들이 송금을 완료한 것처럼 처리하기</button>` : ''}
  <p class="tiny center" style="margin:4px 0 6px;line-height:1.6">밋픽은 송금 내용을 안내해드려요.<br>실제 송금은 각자 직접 해주세요.</p>
  </div>${bottomNav('meet')}`;
};
/* 정산 완료 체크: 내가 보낼 돈이 있는 사람이 직접 눌러요. 보낼 사람 모두가 체크하면 모임이 자동으로 '완료'가 돼요 */
function togglePaid(id){
  const m = findMeeting(id); if(!m || m.settled) return;
  m.paidBy = m.paidBy || {};
  if(m.paidBy.me) delete m.paidBy.me; else m.paidBy.me = true;
  checkAllSettled(m); save(); rerender();
  if(m.settled) showToast('모든 참여자가 정산을 마쳤어요! 모임이 완료로 바뀌었어요 🎉'); else showToast(m.paidBy.me ? '정산 완료로 표시했어요' : '정산 완료 표시를 취소했어요');
}
function checkAllSettled(m){
  if(m.settled) return;
  const owers = calculateSettlement(m).list.filter(r=>r.net<0);
  if(owers.length && owers.every(r=>(m.paidBy||{})[r.id])){
    m.settled = true; m.status = 'done';
    m.chat.push({who:'sys', text:'✅ 모든 참여자의 정산이 완료되었어요.', t:Date.now()});
    addNotice('settle', `「${m.name}」 정산이 완료되었어요`, '모임이 완료 상태로 바뀌었어요', '#/result/'+m.id);
  }
}
function demoPaidOthers(id){
  const m = findMeeting(id); m.paidBy = m.paidBy||{};
  calculateSettlement(m).list.filter(r=>r.net<0 && r.id!=='me').forEach(r=>{ m.paidBy[r.id] = true; });
  checkAllSettled(m); save(); rerender();
}
async function copyAcct(pid){ const P = PEOPLE[pid]||{}; const ok = await copyText(P.acct||''); showToast(ok?`${personName(pid)}님 계좌번호가 복사되었어요 (${P.bank} ${P.acct})`:'복사에 실패했어요.'); }
function shareSettle(id){
  const m = findMeeting(id), {list, tx} = calculateSettlement(m), total = m.expenses.reduce((a,e)=>a+e.amount,0);
  const txt = `[MEETPICK 정산] ${m.name}\n총 지출 ${formatWon(total)}원 (${m.expenses.length}건)\n\n` +
    list.map(r=>`${personName(r.id)}: ${r.net>0?'받을 금액':r.net<0?'보낼 금액':'정산 없음'} ${formatWon(Math.abs(r.net))}원`).join('\n') +
    (tx.length?`\n\n송금 안내\n`+tx.map(t=>`${personName(t.from)} → ${personName(t.to)} ${formatWon(t.v)}원`).join('\n'):'');
  if(!m._shared){ addNotice('settle', `「${m.name}」 정산 내역이 공유됐어요`, '송금 안내를 확인해보세요', '#/result/'+m.id); }
  m._shared = true; m.chat.push({who:'sys', text:'💸 정산 결과가 공유되었어요.', t:Date.now()}); save(); rerender();
  shareText('MEETPICK 정산 결과', txt);
}

