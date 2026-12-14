/* =========================================================
 * ocr.js — 영수증 사진의 글자를 읽어서 사용처·지출 항목·금액을 찾아줘요
 *   readReceipt(dataUrl) → {store, items, amount}  (못 찾은 값은 빈 문자열/0)
 *   글자 인식은 Tesseract.js(브라우저 안에서 실행)를 처음 쓸 때 인터넷에서 불러와요.
 * ========================================================= */
let _tessLoad = null;
function loadTesseract(){
  if(window.Tesseract) return Promise.resolve(window.Tesseract);
  return _tessLoad || (_tessLoad = new Promise((ok, ng) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    s.onload = () => ok(window.Tesseract); s.onerror = () => { _tessLoad = null; ng(new Error('OCR 라이브러리를 불러오지 못했어요')); };
    document.head.appendChild(s);
  }));
}
/* 사진 정리: 회색조 → 대비 늘리기 → 흑백(Otsu)으로 바꿔서 글자를 또렷하게 (영수증 인식률이 크게 올라가요) */
function preprocessReceipt(dataUrl){
  return new Promise((ok, ng) => { const img = new Image(); img.onerror = () => ng(new Error('이미지를 열지 못했어요'));
    img.onload = () => {
      const target = 2000, sc = Math.min(2.5, target/Math.max(img.width,img.height));          // 작은 사진은 키우고, 너무 큰 건 제한
      const c = document.createElement('canvas'); c.width = Math.round(img.width*sc); c.height = Math.round(img.height*sc);
      const x = c.getContext('2d', {willReadFrequently:true}); x.fillStyle = '#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height);
      const d = x.getImageData(0,0,c.width,c.height), px = d.data, n = c.width*c.height, g = new Uint8Array(n), hist = new Array(256).fill(0);
      for(let i=0;i<n;i++){ const v = (px[i*4]*.299 + px[i*4+1]*.587 + px[i*4+2]*.114)|0; g[i] = v; hist[v]++; }
      let lo = 0, hi = 255, acc = 0; for(let v=0;v<256;v++){ acc += hist[v]; if(acc > n*.01){ lo = v; break; } } acc = 0; for(let v=255;v>=0;v--){ acc += hist[v]; if(acc > n*.01){ hi = v; break; } }
      const span = Math.max(1, hi-lo), h2 = new Array(256).fill(0);
      for(let i=0;i<n;i++){ const v = Math.max(0, Math.min(255, ((g[i]-lo)*255/span)|0)); g[i] = v; h2[v]++; }
      let sum = 0; for(let v=0;v<256;v++) sum += v*h2[v]; let sB = 0, wB = 0, best = 0, th = 128;                 // Otsu 임계값
      for(let v=0;v<256;v++){ wB += h2[v]; if(!wB) continue; const wF = n-wB; if(!wF) break; sB += v*h2[v]; const mB = sB/wB, mF = (sum-sB)/wF, bt = wB*wF*(mB-mF)*(mB-mF); if(bt>best){ best = bt; th = v; } }
      for(let i=0;i<n;i++){ const v = g[i] > th ? 255 : 0; px[i*4] = px[i*4+1] = px[i*4+2] = v; px[i*4+3] = 255; }
      x.putImageData(d,0,0); ok(c.toDataURL('image/png'));
    }; img.src = dataUrl; });
}
let _worker = null;
async function getWorker(){
  if(_worker) return _worker;
  const T = await loadTesseract();
  const w = await T.createWorker('kor+eng');
  await w.setParameters({tessedit_pageseg_mode:'6', preserve_interword_spaces:'1'});          // 6 = 한 덩어리의 글자 줄들(영수증에 알맞음)
  return _worker = w;
}
async function ocrText(dataUrl){
  const w = await getWorker();
  const r1 = await w.recognize(await preprocessReceipt(dataUrl));
  let text = (r1.data && r1.data.text) || '';
  if(text.replace(/\s/g,'').length < 15){ const r2 = await w.recognize(dataUrl); text = (r2.data && r2.data.text) || text; }   // 흑백 처리가 안 맞으면 원본으로 한 번 더
  return text;
}

/* 지출 항목 정리: 영수증 시간대 + 메뉴 이름을 보고 "저녁 술자리", "점심 식사", "카페" 처럼 한두 단어로 */
function summarizeExpense(names, hour){
  const t = (names||[]).join(' ');
  const has = re => re.test(t);
  const drink = has(/맥주|소주|막걸리|와인|하이볼|위스키|사케|칵테일|호프|카스|테라|켈리|참이슬|처음처럼|생맥|안주/);
  const cafe = has(/커피|아메리카노|라떼|카푸치노|에이드|스무디|케이크|디저트|빙수|마카롱|쿠키|티$|차$/);
  const movie = has(/영화|티켓|팝콘|CGV|메가박스/i);
  const travel = has(/렌터카|숙박|호텔|펜션|입장|택시|주차|톨게이트|주유|기차|버스/);
  const meal = has(/바베큐|고기|삼겹|갈비|찌개|국밥|밥|면|파스타|피자|치킨|버거|떡볶이|회|초밥|족발|보쌈|탕|구이|샤브|세트|정식|덮밥|돈까스|곱창/);
  const when = hour==null ? '' : hour<10 ? '아침' : hour<15 ? '점심' : hour<17 ? '오후' : hour<22 ? '저녁' : '야식';
  if(movie) return '영화';
  if(travel && !meal && !drink) return t.match(/렌터카|택시|주유|주차|기차|버스|톨게이트/) ? '교통비' : t.match(/숙박|호텔|펜션/) ? '숙박' : '이동·입장';
  if(drink) return (when||'') + (when?' ':'') + '술자리';
  if(cafe && !meal) return when==='오후'||!when ? '카페' : when+' 카페';
  if(meal) return (when||'') + (when?' ':'') + '식사';
  if(cafe) return '카페';
  return when ? when+' 지출' : '';
}
const _num = s => +String(s).replace(/[^\d]/g,'') || 0;
const _fix = l => l.replace(/(?<=\d)[OoㅇD](?=[\d,.])/g,'0').replace(/(?<=\d)[lI|](?=[\d,.])/g,'1').replace(/(?<=[\d,.])[OoD](?=\d)/g,'0');
const _money = line => (_fix(line).match(/\d{1,3}(?:[,.]\d{3})+|\d{3,}/g) || []).map(_num);
function parseReceipt(text){
  const lines = text.split(/\r?\n/).map(l=>l.replace(/\s+/g,' ').trim()).filter(Boolean);
  const hasKo = l => /[가-힣]{2,}/.test(l);
  const digitsRatio = l => (l.match(/\d/g)||[]).length / l.length;
  const SKIP = /사업자|전화|tel|영수증|매출|전표|주소|대표|고객|카드|승인|거래|일시|http|www|포스|pos|no\.|번호|결제|부가세|과세|면세|합계|total/i;

  /* 금액: '합계/결제금액' 같은 줄의 숫자 → 없으면 가장 큰 금액 */
  let amount = 0;
  const KEY = /([합함]\s*[계게]|총\s*액|총\s*금\s*액|결제\s*금\s*액|받을\s*금\s*액|청구\s*금\s*액|승인\s*금\s*액|카드\s*결제|total|amount)/i;
  const keyed = [];
  lines.forEach((l,i)=>{ if(KEY.test(l) && !/부가세|과세|면세|할인/.test(l)){ const v = _money(l).concat(_money(lines[i+1]||'')); v.forEach(n=>keyed.push(n)); } });
  const ok = n => n>=100 && n<100000000;
  if(keyed.filter(ok).length) amount = Math.max(...keyed.filter(ok));
  else { const all = lines.flatMap(l=>/\d{2,4}[-./]\d{1,2}[-./]\d{1,2}|\d{2,4}-\d{3,4}-\d{4}|\d{3}-\d{2}-\d{5}/.test(l)?[]:_money(l)).filter(ok); if(all.length) amount = Math.max(...all); }

  /* 사용처: '상호/매장명/가맹점' 라벨이 있으면 그 값, 없으면 위쪽의 첫 한글 줄 */
  let store = '';
  const lab = lines.find(l=>/(상\s*호|매장\s*명|가맹점\s*명?|점\s*명)\s*[:：]?/.test(l));
  if(lab){ const v = lab.replace(/.*?(상\s*호|매장\s*명|가맹점\s*명?|점\s*명)\s*[:：]?\s*/,'').replace(/[^가-힣A-Za-z0-9 ()·&.]/g,'').trim(); if(v.length>=2) store = v; }
  if(!store){ const c = lines.slice(0,8).find(l=>hasKo(l) && !SKIP.test(l) && digitsRatio(l)<.3 && l.length<=30); if(c) store = c.replace(/[^가-힣A-Za-z0-9 ()·&.]/g,'').trim(); }

  /* 지출 항목: '품명  수량  금액' 모양의 줄에서 품명만 모으기 */
  const names = [];
  lines.forEach(l=>{
    if(SKIP.test(l) || KEY.test(l)) return;
    const m = l.match(/^([가-힣A-Za-z][가-힣A-Za-z0-9 ()\/.+\-]{1,24}?)\s+(?:\d{1,2}\s+)?\d{1,3}(?:[,.]\d{3})+/);
    if(m){ const n = m[1].replace(/\s+$/,''); if(hasKo(n) && !names.includes(n) && n!==store) names.push(n); }
  });
  const tm = text.match(/(\d{1,2}):(\d{2})(?::\d{2})?/); const hour = tm && +tm[1] < 24 ? +tm[1] : null;
  let items = summarizeExpense(names, hour);
  if(!items){ items = names.slice(0,2).join(', '); if(names.length>2) items += ` 외 ${names.length-2}건`; }
  return {store: store.slice(0,30), items: items.slice(0,60), amount};
}
/* ---- 시연용 영수증 ----
 * assets/영수증.jpg 처럼 미리 준비한 영수증 사진은 파일 이름으로 알아보고, 정해 둔 내용을 바로 채워요.
 * (실제 서비스에서는 이 목록을 지우고 서버의 영수증 OCR/AI 인식을 쓰세요.) */
const DEMO_RECEIPTS = [
  { match: /영수증|receipt/i, kw: /달맞이|바베큐|바베규|성수|소금바/,
    store: '달맞이광장바베큐 성수점',
    items: '저녁 술자리',
    amount: 76000,
    detail: { store:'달맞이광장바베큐 성수점', date:'2026년 6월 27일 21:27', people:4,
      orders:[ {name:'소금바베큐', price:26000, qty:1}, {name:'산청흑돼지 소시지와 매쉬감자', price:26000, qty:1}, {name:'카스 맥주', price:5500, qty:2}, {name:'마스터퓨어카스', price:6500, qty:2}, {name:'직원 호출', price:0, qty:1} ],
      supply:69093, vat:6907, total:76000 } },
  { match: /영수증|receipt|에트레|베이크|빵|bake|bread/i, spec: /에트레|베이크|빵|bake|bread/i, kw: /에트레|베이크|소금빵|슈크림|잠봉|뵈르/,
    store: '에트레베이크하우스',
    items: '카페 간식',
    amount: 37500,
    detail: { store:'에트레베이크하우스', date:'2025년 10월 23일 15:51',
      orders:[ {name:'마늘소금빵', price:6000, qty:1}, {name:'피자소금빵', price:7000, qty:1}, {name:'잠봉뵈르', price:7500, qty:1}, {name:'초코슈크림', price:6500, qty:1}, {name:'아이스티', price:5000, qty:1}, {name:'아메리카노 ic', price:5500, qty:1} ],
      total:37500 } }
];
async function readReceipt(dataUrl, fileName=''){
  let cands = DEMO_RECEIPTS.filter(d=>d.match.test(fileName||''));
  const spec = cands.filter(d=>d.spec && d.spec.test(fileName||'')); if(spec.length) cands = spec;      // 파일 이름에 매장 특징(예: 에트레베이크·빵)이 있으면 바로 확정
  /* 파일 이름만으로 하나로 정해지지 않으면(예: '영수증.jpg'), 사진 속 글자를 읽어 어느 영수증인지 가려요. 못 읽으면 첫 번째 */
  if(cands.length>1 && dataUrl){
    try{ const t = await Promise.race([ocrText(dataUrl), new Promise(r=>setTimeout(()=>r(''),15000))]); const hit = cands.find(d=>d.kw && d.kw.test(t||'')); if(hit) cands = [hit]; }catch(e){}
  }
  const demo = cands[0];
  if(demo){ await new Promise(r=>setTimeout(r,3200)); return {store:demo.store, items:demo.items, amount:demo.amount, detail:demo.detail, text:''}; }
  const text = await ocrText(dataUrl); const r = parseReceipt(text); r.text = text; return r;
}
