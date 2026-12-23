import { SDK_VERSION } from "firebase/app";
import {
  FIREBASE_CONFIG,
  IS_PUSH_CONFIGURED,
  PUSH_RECEIVED_MESSAGE,
} from "@/shared/constants/push";

/**
 * 웹 푸시 서비스 워커(/firebase-messaging-sw.js). Firebase SDK가 이 주소를 찾아
 * /firebase-cloud-messaging-push-scope 범위로 등록한다. 화면 요청에는 관여하지 않는다.
 *
 * public의 정적 파일이 아니라 라우트인 이유: 서비스 워커는 환경 변수를 읽지 못하고,
 * 불러오는 SDK 버전도 package.json의 firebase와 같아야 한다. 빌드할 때 둘을 채운다.
 *
 * 리스너는 SDK보다 먼저 등록해야 한다. SDK의 클릭 처리는 이미 열린 탭이 있으면 상세로
 * 이동하지 않을 수 있어, 여기서 처리하고 SDK로 넘기지 않는다.
 */
export const dynamic = "force-static";

const SDK_URL = `https://www.gstatic.com/firebasejs/${SDK_VERSION}`;

const script = `
self.addEventListener("push", (event) => {
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        for (const client of clients) {
          client.postMessage({ type: ${JSON.stringify(PUSH_RECEIVED_MESSAGE)} });
        }
      }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.stopImmediatePropagation();
  event.notification.close();

  const message = event.notification.data && event.notification.data.FCM_MSG;
  const performanceId = message && message.data && message.data.performanceId;
  const path = performanceId
    ? "/detail/" + encodeURIComponent(performanceId)
    : "/notification";
  event.waitUntil(self.clients.openWindow(path));
});

importScripts("${SDK_URL}/firebase-app-compat.js");
importScripts("${SDK_URL}/firebase-messaging-compat.js");

firebase.initializeApp(${JSON.stringify(FIREBASE_CONFIG)});
firebase.messaging();
`;

export function GET() {
  if (!IS_PUSH_CONFIGURED) return new Response(null, { status: 404 });

  return new Response(script, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}
