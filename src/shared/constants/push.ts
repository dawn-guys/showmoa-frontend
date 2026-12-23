/**
 * Firebase 웹 앱 설정. 브라우저에 공개되는 값이라 비밀이 아니다. 백엔드의 서비스
 * 계정과 같은 Firebase 프로젝트여야 한다(다르면 발송이 SENDER_ID_MISMATCH로 실패).
 */
export const FIREBASE_CONFIG = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

/** 웹 푸시 인증서의 공개 키(Firebase 콘솔 > 클라우드 메시징). */
export const FIREBASE_VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;

/** 값이 하나라도 비면 웹 푸시를 끈다(설정 화면의 토글도 숨긴다). */
export const IS_PUSH_CONFIGURED =
  Object.values(FIREBASE_CONFIG).every(Boolean) && !!FIREBASE_VAPID_KEY;

/** 서비스 워커가 푸시를 받았을 때 열린 탭에 보내는 메시지의 type. */
export const PUSH_RECEIVED_MESSAGE = "showmoa:push-received";
