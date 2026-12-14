/* =========================================================
 * sampleData.js — 데모용 예시 데이터
 *  - PEOPLE : 함께하는 가상 친구들(이름·이모지·배경색). 'me'는 로그인한 나예요.
 *  - createSampleData() : 체험 계정에 처음 넣어주는 예시 모임 6개
 * ========================================================= */
const PEOPLE = {
  jw:{name:'전진웅',emoji:'🐶',bg:'#e3f5ee',bank:'카카오뱅크',acct:'3333-01-1234567'}, sj:{name:'김서진',emoji:'🐱',bg:'#e5eefb',bank:'토스뱅크',acct:'1000-2345-6789'},
  se:{name:'마세은',emoji:'🐻',bg:'#f8e9df',bank:'국민은행',acct:'123456-01-234567'}, hj:{name:'박하준',emoji:'🐰',bg:'#f6e7f1',bank:'신한은행',acct:'110-345-678901'},
  yr:{name:'이유리',emoji:'🦊',bg:'#fcefdc',bank:'우리은행',acct:'1002-456-789012'}, dh:{name:'최도현',emoji:'🐼',bg:'#eceff1',bank:'하나은행',acct:'567-890123-45607'},
  me:{name:'김은지',emoji:'🐥',bg:'#fdf4cf',bank:'농협은행',acct:'356-1234-5678-90'}
};   // bank·acct는 시연용 가짜 계좌예요
const BANKS = ['국민은행','신한은행','우리은행','하나은행','NH농협은행','카카오뱅크','토스뱅크','케이뱅크','IBK기업은행','SC제일은행','우체국','새마을금고','수협은행','iM뱅크(대구)','부산은행','광주은행','전북은행','제주은행'];
const makeId = () => Math.random().toString(36).slice(2, 9);

function createSampleData(){
  const now = Date.now();
  return {
    user: {name:'김은지', email:'demo@meetpick.com', photo:null},
    notif: {invite:true, schedule:true, settle:true},
    notices: [
      {id:makeId(), type:'invite', text:'새로운 모임 초대가 도착했어요!', sub:'최도현님이 「신년 등산 모임」에 초대했어요', link:'#/join/abc123', t:now-3600e3, read:false},
      {id:makeId(), type:'schedule', text:'「한강 피크닉」 일정 투표가 시작됐어요', sub:'가능한 날짜를 입력해주세요', link:'#/meeting/m1', t:now-7200e3*3, read:false},
      {id:makeId(), type:'schedule', text:'「연말 송년회」 일정이 확정됐어요', sub:'12월 24일 (목) 오후 7:00', link:'#/meeting/m2', t:now-86400e3, read:true}
    ],
    meetings: [
      {id:'m1', code:'hg2026', name:'한강 피크닉', desc:'인공지능융합학부 동기 모임', place:'여의도 한강공원',
       periodStart:'2026-12-14', periodEnd:'2026-12-31', owner:'jw', members:['jw','sj','me','se'],
       candidates:['2026-12-19','2026-12-20','2026-12-26','2026-12-27'], defaultTime:'14:00',
       avail:{jw:{dates:['2026-12-19','2026-12-20','2026-12-26','2026-12-27'],time:'14:00'},
              sj:{dates:['2026-12-19','2026-12-20','2026-12-26'],time:'14:00'},
              se:{dates:['2026-12-19','2026-12-26','2026-12-27'],time:'13:30'}},
       confirmed:null, status:'active', expenses:[], settled:false, createdAt:now-86400e3*2,
       chat:[
        {who:'jw',text:'이번 피크닉 날짜는 일정 투표로 정하자! 다들 가능한 날짜 입력해줘~',t:now-5400e3},
        {who:'sj',text:'좋아요! 장소는 여의도 한강공원 입구에서 만나는 걸로 해요.',t:now-5300e3},
        {who:'se',text:'그럼 준비물은 어떻게 할까요? 돗자리, 간식, 음료 중에 누가 챙길지 정했나요?',t:now-5200e3},
        {who:'jw',text:'돗자리는 내가 챙겨갈게!',t:now-5100e3},
        {who:'sj',text:'저는 간식 준비할게요 🙂',t:now-5000e3},
        {who:'se',text:'음료는 아직 정해진 사람이 없네요. 조금 더 얘기해봐요!',t:now-4900e3}
       ]},
      {id:'m2', code:'yr1224', name:'연말 송년회', desc:'동아리 연말 모임', place:'강남역 근처',
       periodStart:'2026-12-01', periodEnd:'2026-12-10', owner:'me', members:['me','sj','hj','yr'],
       candidates:['2026-12-23','2026-12-24'], defaultTime:'19:00',
       avail:{me:{dates:['2026-12-23','2026-12-24'],time:'19:00'},sj:{dates:['2026-12-24'],time:'19:00'},hj:{dates:['2026-12-23','2026-12-24'],time:'19:00'},yr:{dates:['2026-12-24'],time:'19:00'}},
       confirmed:{date:'2026-12-24',time:'19:00'}, status:'active', expenses:[], settled:false, createdAt:now-86400e3*12,
       chat:[{who:'hj',text:'24일 저녁 7시 강남역 11번 출구에서 봬요!',t:now-86400e3*2},{who:'me',text:'좋아요 🎄',t:now-86400e3*2+60e3}]},
      {id:'m3', code:'abc123', name:'신년 등산 모임', desc:'새해 첫 일출 보러 가요', place:'북한산 국립공원',
       periodStart:'2026-12-20', periodEnd:'2027-01-10', owner:'dh', members:['dh','yr','hj'],
       candidates:[], defaultTime:'06:00', avail:{}, confirmed:null, status:'active', expenses:[], settled:false, createdAt:now-3600e3, chat:[]},
      {id:'m4', code:'pz1108', name:'피자 먹는 날', desc:'시험 끝난 기념 피자 파티', place:'신촌 피자집',
       periodStart:'2026-11-01', periodEnd:'2026-11-05', owner:'sj', members:['sj','me','jw','se','hj'],
       candidates:['2026-11-08'], defaultTime:'18:00', avail:{}, confirmed:{date:'2026-11-08',time:'18:00'}, status:'done', settled:true, createdAt:now-86400e3*40, chat:[],
       expenses:[{id:makeId(),round:1,store:'도미노피자 신촌점',items:'피자 2판, 사이드',amount:62500,payer:'sj',participants:['sj','me','jw','se','hj'],receipt:null}]},
      {id:'m5', code:'jj1018', name:'제주도 여행 모임', desc:'2박 3일 제주 여행', place:'제주도',
       periodStart:'2026-09-20', periodEnd:'2026-09-30', owner:'me', members:['me','jw','sj','se','hj','yr'],
       candidates:['2026-10-18'], defaultTime:'09:00', avail:{}, confirmed:{date:'2026-10-18',time:'09:00'}, status:'done', settled:true, createdAt:now-86400e3*80, chat:[],
       expenses:[{id:makeId(),round:1,store:'제주 렌터카',items:'렌터카 3일',amount:180000,payer:'me',participants:['me','jw','sj','se','hj','yr'],receipt:null},
                 {id:makeId(),round:2,store:'흑돼지 식당',items:'흑돼지, 음료',amount:156000,payer:'jw',participants:['me','jw','sj','se','hj','yr'],receipt:null}]},
      {id:'m6', code:'mv0927', name:'영화 같이 보기', desc:'주말 영화 모임', place:'CGV 용산',
       periodStart:'2026-09-15', periodEnd:'2026-09-20', owner:'se', members:['se','me','sj','yr'],
       candidates:['2026-09-27'], defaultTime:'15:00', avail:{}, confirmed:{date:'2026-09-27',time:'15:00'}, status:'done', settled:true, createdAt:now-86400e3*100, chat:[],
       expenses:[{id:makeId(),round:1,store:'CGV 용산',items:'영화 티켓 4매, 팝콘',amount:68000,payer:'se',participants:['se','me','sj','yr'],receipt:null}]}
    ]
  };
}
