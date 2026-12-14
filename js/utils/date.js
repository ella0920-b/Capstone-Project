/* =========================================================
 * date.js — 날짜·시간 변환 도우미
 *   parseDate('2026-12-24') → Date 객체         formatYmd(date) → '2026-12-24'
 *   formatDateKo → '12월 24일 (목)'             formatDateDot → '2026.12.24 (목)'
 *   formatDateShort → '12.24'                   formatTime('19:00') → '오후 7:00'
 *   timeAgo(ms) → '3분 전'
 * ========================================================= */
const WEEKDAYS = ['일','월','화','수','목','금','토'];
const parseDate = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const formatYmd = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const todayString = () => formatYmd(new Date());
const formatDateKo = s => { const d = parseDate(s); return `${d.getMonth()+1}월 ${d.getDate()}일 (${WEEKDAYS[d.getDay()]})`; };
const formatDateDot = s => { const d = parseDate(s); return `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')} (${WEEKDAYS[d.getDay()]})`; };
const formatDateShort = s => { const d = parseDate(s); return `${d.getMonth()+1}.${d.getDate()}`; };
const formatTime = t => { if(!t) return ''; let [h,m] = t.split(':').map(Number); const ap = h<12?'오전':'오후'; const hh = h%12===0?12:h%12; return `${ap} ${hh}:${String(m).padStart(2,'0')}`; };
const formatClock = ts => { const d = new Date(ts); return formatTime(`${d.getHours()}:${d.getMinutes()}`); };
const timeAgo = ts => { const s = (Date.now()-ts)/1000; if(s<60) return '방금'; if(s<3600) return Math.floor(s/60)+'분 전'; if(s<86400) return Math.floor(s/3600)+'시간 전'; return Math.floor(s/86400)+'일 전'; };
