import {
  FIREBASE_CONFIG,
  FIREBASE_VAPID_KEY,
  IS_PUSH_CONFIGURED,
} from "@/shared/constants/push";
import { apiFetch } from "./api";

/**
 * 이 기기의 웹 푸시 등록.
 *
 * 서버는 마지막 로그인·로그아웃보다 먼저 등록된 토큰과 14일 동안 다시 등록되지 않은
 * 토큰을 버린다. 그래서 토큰 값이 같아도 로그인할 때마다, 로그인한 채 사이트를 열
 * 때마다 다시 등록해야 한다(백엔드 docs/notification-plan.md "프론트와 맞출 것").
 *
 * 알림을 켠 계정을 기기에 저장한다. 로그아웃해도 지우지 않아 같은 계정이 다시
 * 로그인하면 이어서 받고, 다른 계정은 직접 켜기 전까지 받지 않는다.
 */

const STORAGE_KEY = "showmoa:push";
const CHANGE_EVENT = "showmoa:push-change";
const DEVICE_TOKENS_PATH = "/api/device-tokens";
const LOGOUT_WAIT_MS = 3000;

interface PushDevice {
  userId: number;
  token: string;
}

function readDevice(): PushDevice | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? (JSON.parse(saved) as PushDevice) : null;
  } catch {
    return null;
  }
}

function writeDevice(device: PushDevice | null) {
  if (device) localStorage.setItem(STORAGE_KEY, JSON.stringify(device));
  else localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** 이 기기에서 알림을 켠 계정. 브라우저 권한이 없으면 꺼진 것으로 본다. */
export function getPushUserId(): number | null {
  if (!IS_PUSH_CONFIGURED || !isPushSupported()) return null;
  if (Notification.permission !== "granted") return null;
  return readDevice()?.userId ?? null;
}

/** useSyncExternalStore용 구독. 권한은 브라우저 설정에서도 바뀌어 탭으로 돌아올 때 다시 본다. */
export function subscribePush(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
    document.removeEventListener("visibilitychange", onChange);
  };
}

export function isPushSupported() {
  return (
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

// Firebase SDK는 알림을 켠 기기에서만 받는다.
async function loadMessaging() {
  const [{ getApps, initializeApp }, messaging] = await Promise.all([
    import("firebase/app"),
    import("firebase/messaging"),
  ]);
  const app = getApps()[0] ?? initializeApp(FIREBASE_CONFIG);
  return { ...messaging, instance: messaging.getMessaging(app) };
}

async function issueToken() {
  const { getToken, instance } = await loadMessaging();
  return getToken(instance, { vapidKey: FIREBASE_VAPID_KEY });
}

function putToken(token: string) {
  return apiFetch<void>(DEVICE_TOKENS_PATH, { method: "PUT", body: { token } });
}

/** 권한을 받은 뒤 이 기기를 등록한다. 실패하면 꺼진 상태로 남는다. */
export async function enablePush(userId: number) {
  const token = await issueToken();
  await putToken(token);
  writeDevice({ userId, token });
}

/**
 * 이 기기의 알림을 끈다. 서버의 토큰 삭제와 브라우저의 구독 해제 중 하나만 되어도
 * 푸시가 오지 않으므로, 둘 다 실패했을 때만 실패로 본다.
 */
export async function disablePush() {
  const device = readDevice();
  const results = await Promise.allSettled([
    device
      ? apiFetch<void>(DEVICE_TOKENS_PATH, {
          method: "DELETE",
          body: { token: device.token },
        })
      : Promise.resolve(),
    loadMessaging().then(({ deleteToken, instance }) => deleteToken(instance)),
  ]);

  const [server, browser] = results;
  if (server.status === "rejected" && browser.status === "rejected") {
    throw server.reason;
  }
  writeDevice(null);
}

/**
 * 알림을 켜 둔 계정이면 토큰을 다시 등록한다. 화면과 무관한 일이라 실패해도 알리지
 * 않는다. 다음에 사이트를 열 때 다시 시도한다.
 */
export async function syncPush(userId: number) {
  if (getPushUserId() !== userId) return;

  try {
    const token = await issueToken();
    // 토큰을 받는 사이에 알림을 껐거나 계정이 바뀌었으면 등록하지 않는다.
    if (getPushUserId() !== userId) return;
    await putToken(token);
    if (getPushUserId() === userId) writeDevice({ userId, token });
  } catch (error) {
    console.warn("웹 푸시 기기 등록 실패", error);
  }
}

/**
 * 로그아웃 요청 직전에 부른다(뒤에 부르면 401). 실패해도 서버가 발송 직전에 거르므로
 * 로그아웃을 막지 않고, 응답이 늦어도 오래 기다리지 않는다.
 */
export async function releasePushBeforeLogout() {
  const device = readDevice();
  if (!device) return;

  try {
    await apiFetch<void>(DEVICE_TOKENS_PATH, {
      method: "DELETE",
      body: { token: device.token },
      signal: AbortSignal.timeout(LOGOUT_WAIT_MS),
    });
  } catch {
    // 서버가 마지막 로그아웃 시각으로 거른다.
  }
}
