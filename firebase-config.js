/* =========================================================
 * firebase-config.js — 서버 저장(Firebase) 설정값
 *
 *  비워 두면(null) 지금처럼 "이 브라우저에만 저장"하는 체험 모드로 동작해요.
 *  Firebase 콘솔 > 프로젝트 설정 > 내 앱(웹) 의 firebaseConfig 값을 아래에 붙여 넣으면 서버 저장이 켜져요.
 *  (이 값은 공개되어도 괜찮은 값이에요. 실제 보호는 firestore.rules 가 해요.)
 *  자세한 순서는 SERVER_SETUP.md 를 보세요.
 * ========================================================= */
window.FIREBASE_CONFIG = null;
/* 예)
window.FIREBASE_CONFIG = {
  apiKey: "AIza...",
  authDomain: "내프로젝트.firebaseapp.com",
  projectId: "내프로젝트",
  storageBucket: "내프로젝트.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};
*/
